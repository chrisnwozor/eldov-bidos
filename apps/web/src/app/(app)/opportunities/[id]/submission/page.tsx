import { SubmissionClient } from "@/components/opportunities/submission/submission-client"

export default async function OpportunitySubmissionPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return <SubmissionClient opportunityId={id} />
}
