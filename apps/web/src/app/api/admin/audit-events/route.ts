import { getDatabase } from "@/lib/db/client"
import { auditEventsResponse, requireAdminApiSession } from "@/lib/api/admin"
import { internalErrorResponse } from "@/lib/api/responses"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/** Administrator-only audit trail with filters and pagination. */
export async function GET(request: Request): Promise<Response> {
  const unauthorized = await requireAdminApiSession()

  if (unauthorized) {
    return unauthorized
  }

  try {
    return await auditEventsResponse(getDatabase(), request)
  } catch {
    return internalErrorResponse()
  }
}
