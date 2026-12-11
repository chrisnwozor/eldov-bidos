import { ContractsClient } from "@/components/contracts/contracts-client"

export default async function ContractsPage({
  searchParams,
}: {
  searchParams: Promise<{ opportunityId?: string }>
}) {
  const { opportunityId } = await searchParams

  return <ContractsClient initialOpportunityId={opportunityId} />
}
