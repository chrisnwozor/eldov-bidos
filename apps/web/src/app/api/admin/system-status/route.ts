import { getDatabase } from "@/lib/db/client"
import { requireAdminApiSession, systemStatusResponse } from "@/lib/api/admin"
import { internalErrorResponse } from "@/lib/api/responses"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/** Administrator-only status: health, migration count, version, data source. */
export async function GET(): Promise<Response> {
  const unauthorized = await requireAdminApiSession()

  if (unauthorized) {
    return unauthorized
  }

  try {
    return await systemStatusResponse(getDatabase())
  } catch {
    return internalErrorResponse()
  }
}
