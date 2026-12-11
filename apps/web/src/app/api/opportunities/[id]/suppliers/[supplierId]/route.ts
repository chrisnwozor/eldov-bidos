import { getDatabase } from "@/lib/db/client"
import { requireApiSession } from "@/lib/api/auth"
import { unlinkOpportunitySupplierResponse } from "@/lib/api/suppliers"
import { internalErrorResponse } from "@/lib/api/responses"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type RouteContext = {
  params: Promise<{ id: string; supplierId: string }>
}

export async function DELETE(
  _request: Request,
  context: RouteContext
): Promise<Response> {
  const unauthorized = await requireApiSession()

  if (unauthorized) {
    return unauthorized
  }

  try {
    const { id, supplierId } = await context.params

    return await unlinkOpportunitySupplierResponse(getDatabase(), id, supplierId)
  } catch {
    return internalErrorResponse()
  }
}
