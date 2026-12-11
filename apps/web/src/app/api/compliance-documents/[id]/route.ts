import { getDatabase } from "@/lib/db/client"
import { requireApiActor, requireApiSession } from "@/lib/api/auth"
import {
  deleteComplianceDocumentResponse,
  getComplianceDocumentResponse,
  updateComplianceDocumentResponse,
} from "@/lib/api/compliance-documents"
import { internalErrorResponse } from "@/lib/api/responses"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function GET(
  _request: Request,
  context: RouteContext
): Promise<Response> {
  const unauthorized = await requireApiSession()

  if (unauthorized) {
    return unauthorized
  }

  try {
    const { id } = await context.params

    return await getComplianceDocumentResponse(getDatabase(), id)
  } catch {
    return internalErrorResponse()
  }
}

export async function PUT(
  request: Request,
  context: RouteContext
): Promise<Response> {
  const actor = await requireApiActor()

  if (actor instanceof Response) {
    return actor
  }

  try {
    const { id } = await context.params

    return await updateComplianceDocumentResponse(
      getDatabase(),
      id,
      request,
      actor
    )
  } catch {
    return internalErrorResponse()
  }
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
    const { id } = await context.params

    return await deleteComplianceDocumentResponse(getDatabase(), id, actor)
  } catch {
    return internalErrorResponse()
  }
}
