import { getDatabase } from "@/lib/db/client"
import { requireApiActor, requireApiSession } from "@/lib/api/auth"
import {
  createOpportunityResponse,
  listOpportunitiesResponse,
} from "@/lib/api/opportunities"
import { errorResponse, internalErrorResponse } from "@/lib/api/responses"
import { opportunityStatuses } from "@/lib/api/schemas"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

function getStatusFilter(request: Request | undefined) {
  const value = new URL(request?.url ?? "http://localhost").searchParams.get(
    "status"
  ) ?? "active"

  return opportunityStatuses.includes(
    value as (typeof opportunityStatuses)[number]
  )
    ? (value as (typeof opportunityStatuses)[number])
    : null
}

export async function GET(request?: Request): Promise<Response> {
  const unauthorized = await requireApiSession()

  if (unauthorized) {
    return unauthorized
  }

  const status = getStatusFilter(request)

  if (!status) {
    return errorResponse(400, "Validation failed.", [
      {
        path: "status",
        message: "Status must be active or archived.",
      },
    ])
  }

  try {
    return await listOpportunitiesResponse(getDatabase(), status)
  } catch {
    return internalErrorResponse()
  }
}

export async function POST(request: Request): Promise<Response> {
  const actor = await requireApiActor()

  if (actor instanceof Response) {
    return actor
  }

  try {
    return await createOpportunityResponse(getDatabase(), request, actor)
  } catch {
    return internalErrorResponse()
  }
}
