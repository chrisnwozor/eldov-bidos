import { getDatabase } from "@/lib/db/client"
import { exportCsvResponse, requireAdminApiActor } from "@/lib/api/admin"
import { isExportDatasetId } from "@/lib/admin/export-datasets"
import { internalErrorResponse, notFoundResponse } from "@/lib/api/responses"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type RouteContext = {
  params: Promise<{ dataset: string }>
}

/**
 * Administrator-only CSV download for one dataset. The dataset name is
 * checked against a fixed list, so no path value reaches a query.
 */
export async function GET(
  _request: Request,
  context: RouteContext
): Promise<Response> {
  const authenticated = await requireAdminApiActor()

  if ("response" in authenticated) {
    return authenticated.response
  }

  const { dataset } = await context.params

  if (!isExportDatasetId(dataset)) {
    return notFoundResponse("Export dataset not found.")
  }

  try {
    return await exportCsvResponse(getDatabase(), dataset, authenticated.actor)
  } catch {
    return internalErrorResponse()
  }
}
