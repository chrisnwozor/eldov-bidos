import { loadEnvConfig } from "@next/env"

/**
 * Seed the PostgreSQL database with the demo workspace data.
 *
 * Usage: `npm run db:seed --workspace=web`
 * Safe to run more than once: each table is seeded only when it is empty.
 */

async function main() {
  loadEnvConfig(process.cwd())

  const [
    { getDatabase, closeDatabase },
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
    import("@/lib/db/repository"),
    import("@/lib/demo-opportunity-store"),
    import("@/lib/demo-compliance-store"),
    import("@/lib/api/schemas"),
  ])

  const db = getDatabase()

  try {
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

        await createOpportunityRecord(db, record)
      }

      console.info(`Seeded ${defaults.opportunities.length} opportunities.`)
    } else {
      console.info(`Skipped opportunities: ${opportunityCount} rows already exist.`)
    }

    const complianceCount = await countComplianceDocuments(db)

    if (complianceCount === 0) {
      const defaults = createDefaultDemoComplianceState()

      for (const document of defaults.documents) {
        await upsertComplianceDocument(db, document)
      }

      console.info(`Seeded ${defaults.documents.length} compliance documents.`)
    } else {
      console.info(
        `Skipped compliance documents: ${complianceCount} rows already exist.`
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
