import { ComplianceReviewClient } from "@/components/opportunities/compliance-review/compliance-review-client"

export default async function OpportunityComplianceReviewPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return <ComplianceReviewClient opportunityId={id} />
}
