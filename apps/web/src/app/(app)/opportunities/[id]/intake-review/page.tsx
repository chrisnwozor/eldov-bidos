import { IntakeReviewClient } from "@/components/opportunities/intake-review/intake-review-client"

export default async function OpportunityIntakeReviewPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return <IntakeReviewClient opportunityId={id} />
}
