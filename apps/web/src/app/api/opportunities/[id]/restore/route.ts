import { getDatabase } from "@/lib/db/client"
import { requireApiSession } from "@/lib/api/auth"
import { restoreOpportunityResponse } from "@/lib/api/opportunities"
import { internalErrorResponse } from "@/lib/api/responses"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function POST(
  _request: Request,
  context: RouteContext
): Promise<Response> {
  const unauthorized = await requireApiSession()

  if (unauthorized) {
    return unauthorized
  }

  try {
    const { id } = await context.params

    return await restoreOpportunityResponse(getDatabase(), id)
  } catch {
    return internalErrorResponse()
  }
}
