import { AssessmentClient } from "@/components/opportunities/assessment/assessment-client"

export default async function OpportunityAssessmentPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return <AssessmentClient opportunityId={id} />
}
