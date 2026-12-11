import { getDatabase } from "@/lib/db/client"
import { requireApiActor } from "@/lib/api/auth"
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
  const actor = await requireApiActor()

  if (actor instanceof Response) {
    return actor
  }

  try {
    const { id, supplierId } = await context.params

    return await unlinkOpportunitySupplierResponse(
      getDatabase(),
      id,
      supplierId,
      actor
    )
  } catch {
    return internalErrorResponse()
  }
}
