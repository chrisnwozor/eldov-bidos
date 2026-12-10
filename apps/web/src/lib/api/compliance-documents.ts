import type { Database } from "@/lib/db/client"
import {
  complianceDocumentInputSchema,
  complianceDocumentRecordSchema,
  resourceIdSchema,
} from "@/lib/api/schemas"
import {
  errorResponse,
  internalErrorResponse,
  jsonResponse,
  noContentResponse,
  notFoundResponse,
  readJson,
  validationErrorResponse,
} from "@/lib/api/responses"
import {
  clearComplianceDocument,
  getComplianceDocument,
  listComplianceDocuments,
  updateComplianceDocumentById,
  upsertComplianceDocument,
} from "@/lib/db/repository"

/**
 * Request handlers for the compliance document API. The vault stores one
 * record per document type, so a POST for an existing type replaces it.
 */

export async function listComplianceDocumentsResponse(
  db: Database
): Promise<Response> {
  try {
    const documents = await listComplianceDocuments(db)

    return jsonResponse({ documents })
  } catch {
    return internalErrorResponse()
  }
}

export async function createComplianceDocumentResponse(
  db: Database,
  request: Request
): Promise<Response> {
  const parsedJson = await readJson(request)

  if (!parsedJson.ok) {
    return parsedJson.response
  }

  const parsed = complianceDocumentInputSchema.safeParse(parsedJson.value)

  if (!parsed.success) {
    return validationErrorResponse(parsed.error)
  }

  try {
    const result = await upsertComplianceDocument(db, parsed.data)

    const document = complianceDocumentRecordSchema.parse(result.document)

    return jsonResponse({ document }, result.created ? 201 : 200)
  } catch {
    return internalErrorResponse()
  }
}

export async function getComplianceDocumentResponse(
  db: Database,
  id: string
): Promise<Response> {
  const parsedId = resourceIdSchema.safeParse(id)

  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error)
  }

  try {
    const document = await getComplianceDocument(db, id)

    if (!document) {
      return notFoundResponse("Compliance document not found.")
    }

    return jsonResponse({
      document: complianceDocumentRecordSchema.parse(document),
    })
  } catch {
    return internalErrorResponse()
  }
}

export async function updateComplianceDocumentResponse(
  db: Database,
  id: string,
  request: Request
): Promise<Response> {
  const parsedId = resourceIdSchema.safeParse(id)

  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error)
  }

  const parsedJson = await readJson(request)

  if (!parsedJson.ok) {
    return parsedJson.response
  }

  const parsed = complianceDocumentInputSchema.safeParse(parsedJson.value)

  if (!parsed.success) {
    return validationErrorResponse(parsed.error)
  }

  if (parsed.data.documentId && parsed.data.documentId !== id) {
    return errorResponse(400, "Validation failed.", [
      {
        path: "documentId",
        message: "The body documentId must match the URL id.",
      },
    ])
  }

  try {
    const document = await updateComplianceDocumentById(db, id, parsed.data)

    if (!document) {
      return notFoundResponse("Compliance document not found.")
    }

    return jsonResponse({
      document: complianceDocumentRecordSchema.parse(document),
    })
  } catch {
    return internalErrorResponse()
  }
}

export async function deleteComplianceDocumentResponse(
  db: Database,
  id: string
): Promise<Response> {
  const parsedId = resourceIdSchema.safeParse(id)

  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error)
  }

  try {
    const cleared = await clearComplianceDocument(db, id)

    if (!cleared) {
      return notFoundResponse("Compliance document not found.")
    }

    return noContentResponse()
  } catch {
    return internalErrorResponse()
  }
}
