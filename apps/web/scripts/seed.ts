import { loadEnvConfig } from "@next/env"

/**
 * Seed the PostgreSQL database with the demo workspace data.
 *
 * Usage: `npm run db:seed --workspace=web`
 * Safe to run more than once: each group of tables is seeded only when it is
 * empty. Opportunities and compliance documents share one transaction.
 * Suppliers, their links and contracts are written with their own repository
 * transactions, because each contract insert is already atomic.
 */

async function main() {
  loadEnvConfig(process.cwd())

  const [
    { closeDatabase, getPool },
    { drizzle },
    { databaseSchema },
    {
      countComplianceDocuments,
      countContracts,
      countOpportunityRecords,
      countSuppliers,
      createContractRecord,
      createOpportunityRecord,
      createSupplierRecord,
      linkSupplierToOpportunity,
      listOpportunityRecords,
      upsertComplianceDocument,
    },
    { createDefaultDemoOpportunityState },
    { createDefaultDemoComplianceState },
    { createDefaultDemoProcurementState },
    { opportunityRecordSchema },
  ] = await Promise.all([
    import("@/lib/db/client"),
    import("drizzle-orm/node-postgres"),
    import("@/lib/db/schema"),
    import("@/lib/db/repository"),
    import("@/lib/demo-opportunity-store"),
    import("@/lib/demo-compliance-store"),
    import("@/lib/demo-procurement-store"),
    import("@/lib/api/schemas"),
  ])

  const pool = getPool()
  let seededOpportunityCount = 0
  let skippedOpportunityCount = 0
  let seededDocumentCount = 0
  let skippedDocumentCount = 0
  let seededSupplierCount = 0
  let skippedSupplierCount = 0
  let seededContractCount = 0
  let skippedContractCount = 0

  try {
    const client = await pool.connect()
    const db = drizzle(client, { schema: databaseSchema })
    let shouldSeedProcurement = false
    let activeOpportunityIds: string[] = []

    try {
      await client.query("begin")

      const opportunityCount = await countOpportunityRecords(db)

      if (opportunityCount === 0) {
        const defaults = createDefaultDemoOpportunityState()
        const reviewByOpportunityId = new Map(
          defaults.intakeReviews.map((review) => [review.opportunityId, review])
        )
        const assessmentByOpportunityId = new Map(
          defaults.assessments.map((assessment) => [
            assessment.opportunityId,
            assessment,
          ])
        )
        const submissionByOpportunityId = new Map(
          defaults.submissions.map((submission) => [
            submission.opportunityId,
            submission,
          ])
        )

        for (const opportunity of defaults.opportunities) {
          const record = opportunityRecordSchema.parse({
            opportunity,
            intakeReview: reviewByOpportunityId.get(opportunity.id) ?? null,
            complianceReview: null,
            assessment: assessmentByOpportunityId.get(opportunity.id) ?? null,
            submission: submissionByOpportunityId.get(opportunity.id) ?? null,
          })
          const created = await createOpportunityRecord(db, record)

          if (!created) {
            throw new Error("Opportunity insert did not return a row.")
          }

          seededOpportunityCount += 1
        }
      } else {
        skippedOpportunityCount = opportunityCount
      }

      const complianceCount = await countComplianceDocuments(db)

      if (complianceCount === 0) {
        const defaults = createDefaultDemoComplianceState()

        for (const document of defaults.documents) {
          await upsertComplianceDocument(db, document)
          seededDocumentCount += 1
        }
      } else {
        skippedDocumentCount = complianceCount
      }

      const supplierCount = await countSuppliers(db)

      shouldSeedProcurement = supplierCount === 0
      activeOpportunityIds = (await listOpportunityRecords(db)).map(
        (record) => record.opportunity.id
      )

      if (!shouldSeedProcurement) {
        skippedSupplierCount = supplierCount
        skippedContractCount = await countContracts(db)
      }

      await client.query("commit")
    } catch (error) {
      await client.query("rollback").catch(() => undefined)
      throw error
    } finally {
      client.release()
    }

    if (shouldSeedProcurement) {
      const procurementClient = await pool.connect()
      const procurementDb = drizzle(procurementClient, {
        schema: databaseSchema,
      })
      const defaults = createDefaultDemoProcurementState()
      const existingOpportunityIds = new Set(activeOpportunityIds)

      try {
        for (const supplier of defaults.suppliers) {
          const { id, opportunityIds, ...input } = supplier
          const created = await createSupplierRecord(
            procurementDb,
            id,
            input
          )

          if (!created) {
            throw new Error("Supplier insert did not return a row.")
          }

          for (const opportunityId of opportunityIds) {
            if (existingOpportunityIds.has(opportunityId)) {
              await linkSupplierToOpportunity(
                procurementDb,
                opportunityId,
                id
              )
            }
          }

          seededSupplierCount += 1
        }

        for (const record of defaults.contracts) {
          const opportunityId = record.contract.opportunityId
          const created = await createContractRecord(procurementDb, {
            ...record,
            contract: {
              ...record.contract,
              opportunityId:
                opportunityId && existingOpportunityIds.has(opportunityId)
                  ? opportunityId
                  : null,
            },
          })

          if (!created) {
            throw new Error("Contract insert did not return a row.")
          }

          seededContractCount += 1
        }
      } finally {
        procurementClient.release()
      }
    }

    if (seededOpportunityCount > 0) {
      console.info(`Seeded ${seededOpportunityCount} opportunities.`)
    } else {
      console.info(
        `Skipped opportunities: ${skippedOpportunityCount} rows already exist.`
      )
    }

    if (seededDocumentCount > 0) {
      console.info(`Seeded ${seededDocumentCount} compliance documents.`)
    } else {
      console.info(
        `Skipped compliance documents: ${skippedDocumentCount} rows already exist.`
      )
    }

    if (seededSupplierCount > 0) {
      console.info(
        `Seeded ${seededSupplierCount} suppliers and ${seededContractCount} contracts.`
      )
    } else {
      console.info(
        `Skipped suppliers and contracts: ${skippedSupplierCount} supplier rows already exist (${skippedContractCount} contracts).`
      )
    }
  } finally {
    await closeDatabase()
  }
}

main().catch(() => {
  // Never print the connection string, host, user or database error text.
  console.error("Database seed failed. Check DATABASE_URL and the database server.")
  process.exitCode = 1
})
