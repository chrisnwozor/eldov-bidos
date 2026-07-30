import { OpportunitiesClient } from "@/components/opportunities/opportunities-client"
import { activeOpportunities } from "@/lib/mock-data"

export default function OpportunitiesPage() {
  return <OpportunitiesClient initialOpportunities={activeOpportunities} />
}
