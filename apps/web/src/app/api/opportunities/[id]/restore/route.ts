import { getDatabase } from "@/lib/db/client"
import { requireApiActor } from "@/lib/api/auth"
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
  const actor = await requireApiActor()

  if (actor instanceof Response) {
    return actor
  }

  try {
    const { id } = await context.params

    return await restoreOpportunityResponse(getDatabase(), id, actor)
  } catch {
    return internalErrorResponse()
  }
}
