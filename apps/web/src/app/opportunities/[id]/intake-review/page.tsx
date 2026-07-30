import { notFound } from "next/navigation"

import { IntakeReviewClient } from "@/components/opportunities/intake-review/intake-review-client"
import { getTenderIntakeReviewByOpportunityId } from "@/lib/mock-data"

export default async function OpportunityIntakeReviewPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const intakeReview = getTenderIntakeReviewByOpportunityId(id)

  if (!intakeReview) {
    notFound()
  }

  return <IntakeReviewClient initialReview={intakeReview} />
}
