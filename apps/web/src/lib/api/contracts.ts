import type { Database } from "@/lib/db/client"
import {
  contractRecordSchema,
  resourceIdSchema,
} from "@/lib/api/schemas"
import {
  errorResponse,
  internalErrorResponse,
  jsonResponse,
  notFoundResponse,
  readJson,
  validationErrorResponse,
} from "@/lib/api/responses"
import {
  createContractRecord,
  getContractRecord,
  listContractRecords,
  replaceContractRecord,
} from "@/lib/db/repository"

/**
 * Request handlers for the contract API. A contract is written with its
 * milestones in one request, so one contract edit stays atomic.
 */

export async function listContractsResponse(db: Database): Promise<Response> {
  try {
    return jsonResponse({ contracts: await listContractRecords(db) })
  } catch {
    return internalErrorResponse()
  }
}

export async function createContractResponse(
  db: Database,
  request: Request
): Promise<Response> {
  const parsedJson = await readJson(request)

  if (!parsedJson.ok) {
    return parsedJson.response
  }

  const parsed = contractRecordSchema.safeParse(parsedJson.value)

  if (!parsed.success) {
    return validationErrorResponse(parsed.error)
  }

  try {
    const created = await createContractRecord(db, parsed.data)

    if (!created) {
      return errorResponse(409, "A contract with this id already exists.")
    }

    return jsonResponse({ contract: created }, 201)
  } catch {
    return internalErrorResponse()
  }
}

export async function getContractResponse(
  db: Database,
  id: string
): Promise<Response> {
  const parsedId = resourceIdSchema.safeParse(id)

  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error)
  }

  try {
    const record = await getContractRecord(db, id)

    if (!record) {
      return notFoundResponse("Contract not found.")
    }

    return jsonResponse({ contract: record })
  } catch {
    return internalErrorResponse()
  }
}

export async function updateContractResponse(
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

  const parsed = contractRecordSchema.safeParse(parsedJson.value)

  if (!parsed.success) {
    return validationErrorResponse(parsed.error)
  }

  if (parsed.data.contract.id !== id) {
    return errorResponse(400, "Validation failed.", [
      {
        path: "contract.id",
        message: "The body id must match the URL id.",
      },
    ])
  }

  try {
    const updated = await replaceContractRecord(db, parsed.data)

    if (!updated) {
      return notFoundResponse("Contract not found.")
    }

    return jsonResponse({ contract: updated })
  } catch {
    return internalErrorResponse()
  }
}
