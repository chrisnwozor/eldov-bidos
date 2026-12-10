import { loadEnvConfig } from "@next/env"

/**
 * Seed the PostgreSQL database with the demo workspace data.
 *
 * Usage: `npm run db:seed --workspace=web`
 * Safe to run more than once: each table is seeded only when it is empty.
 * Both tables are written in one transaction, so a failure leaves no partial
 * seed behind.
 */

async function main() {
  loadEnvConfig(process.cwd())

  const [
    { closeDatabase, getPool },
    { drizzle },
    { databaseSchema },
    {
      countComplianceDocuments,
      countOpportunityRecords,
      createOpportunityRecord,
      upsertComplianceDocument,
    },
    { createDefaultDemoOpportunityState },
    { createDefaultDemoComplianceState },
    { opportunityRecordSchema },
  ] = await Promise.all([
    import("@/lib/db/client"),
    import("drizzle-orm/node-postgres"),
    import("@/lib/db/schema"),
    import("@/lib/db/repository"),
    import("@/lib/demo-opportunity-store"),
    import("@/lib/demo-compliance-store"),
    import("@/lib/api/schemas"),
  ])

  const pool = getPool()
  let seededOpportunityCount = 0
  let skippedOpportunityCount = 0
  let seededDocumentCount = 0
  let skippedDocumentCount = 0

  try {
    const client = await pool.connect()
    const db = drizzle(client, { schema: databaseSchema })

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

      await client.query("commit")
    } catch (error) {
      await client.query("rollback").catch(() => undefined)
      throw error
    } finally {
      client.release()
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
  } finally {
    await closeDatabase()
  }
}

main().catch(() => {
  // Never print the connection string, host, user or database error text.
  console.error("Database seed failed. Check DATABASE_URL and the database server.")
  process.exitCode = 1
})
