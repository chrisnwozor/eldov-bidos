import type { Database } from "@/lib/db/client"
import {
  resourceIdSchema,
  supplierCreateSchema,
  supplierInputSchema,
  supplierLinkSchema,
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
  createSupplierRecord,
  deactivateSupplierRecord,
  getOpportunityRecord,
  getSupplier,
  linkSupplierToOpportunity,
  listOpportunitySupplierIds,
  listSuppliers,
  unlinkSupplierFromOpportunity,
  updateSupplierRecord,
} from "@/lib/db/repository"

/**
 * Request handlers for the supplier API and the opportunity-supplier links.
 * Route files are thin wrappers so the tests can use an in-process Postgres.
 */

function createSupplierId(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40)

  return `supplier-${slug || "record"}-${Date.now().toString(36)}`
}

export async function listSuppliersResponse(db: Database): Promise<Response> {
  try {
    return jsonResponse({ suppliers: await listSuppliers(db) })
  } catch {
    return internalErrorResponse()
  }
}

export async function createSupplierResponse(
  db: Database,
  request: Request
): Promise<Response> {
  const parsedJson = await readJson(request)

  if (!parsedJson.ok) {
    return parsedJson.response
  }

  const parsed = supplierCreateSchema.safeParse(parsedJson.value)

  if (!parsed.success) {
    return validationErrorResponse(parsed.error)
  }

  const { id, ...input } = parsed.data
  const supplierId = id ?? createSupplierId(input.name)

  try {
    const created = await createSupplierRecord(db, supplierId, input)

    if (!created) {
      return errorResponse(409, "A supplier with this id already exists.")
    }

    return jsonResponse({ supplier: created }, 201)
  } catch {
    return internalErrorResponse()
  }
}

export async function getSupplierResponse(
  db: Database,
  id: string
): Promise<Response> {
  const parsedId = resourceIdSchema.safeParse(id)

  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error)
  }

  try {
    const supplier = await getSupplier(db, id)

    if (!supplier) {
      return notFoundResponse("Supplier not found.")
    }

    return jsonResponse({ supplier })
  } catch {
    return internalErrorResponse()
  }
}

export async function updateSupplierResponse(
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

  const parsed = supplierInputSchema.safeParse(parsedJson.value)

  if (!parsed.success) {
    return validationErrorResponse(parsed.error)
  }

  try {
    const updated = await updateSupplierRecord(db, id, parsed.data)

    if (!updated) {
      return notFoundResponse("Supplier not found.")
    }

    return jsonResponse({ supplier: updated })
  } catch {
    return internalErrorResponse()
  }
}

/** Deactivate, never delete. The row and its links stay in the database. */
export async function deactivateSupplierResponse(
  db: Database,
  id: string
): Promise<Response> {
  const parsedId = resourceIdSchema.safeParse(id)

  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error)
  }

  try {
    const existing = await getSupplier(db, id)

    if (!existing) {
      return notFoundResponse("Supplier not found.")
    }

    if (existing.status === "active") {
      await deactivateSupplierRecord(db, id)
    }

    return noContentResponse()
  } catch {
    return internalErrorResponse()
  }
}

export async function listOpportunitySuppliersResponse(
  db: Database,
  opportunityId: string
): Promise<Response> {
  const parsedId = resourceIdSchema.safeParse(opportunityId)

  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error)
  }

  try {
    const opportunity = await getOpportunityRecord(db, opportunityId)

    if (!opportunity) {
      return notFoundResponse("Opportunity not found.")
    }

    const linkedIds = new Set(
      await listOpportunitySupplierIds(db, opportunityId)
    )
    const suppliers = (await listSuppliers(db)).filter((supplier) =>
      linkedIds.has(supplier.id)
    )

    return jsonResponse({ suppliers })
  } catch {
    return internalErrorResponse()
  }
}

export async function linkOpportunitySupplierResponse(
  db: Database,
  opportunityId: string,
  request: Request
): Promise<Response> {
  const parsedId = resourceIdSchema.safeParse(opportunityId)

  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error)
  }

  const parsedJson = await readJson(request)

  if (!parsedJson.ok) {
    return parsedJson.response
  }

  const parsed = supplierLinkSchema.safeParse(parsedJson.value)

  if (!parsed.success) {
    return validationErrorResponse(parsed.error)
  }

  try {
    const linked = await linkSupplierToOpportunity(
      db,
      opportunityId,
      parsed.data.supplierId
    )

    if (!linked) {
      return notFoundResponse("Opportunity or supplier not found.")
    }

    const supplier = await getSupplier(db, parsed.data.supplierId)

    return jsonResponse({ supplier }, 201)
  } catch {
    return internalErrorResponse()
  }
}

export async function unlinkOpportunitySupplierResponse(
  db: Database,
  opportunityId: string,
  supplierId: string
): Promise<Response> {
  const parsedOpportunityId = resourceIdSchema.safeParse(opportunityId)
  const parsedSupplierId = resourceIdSchema.safeParse(supplierId)

  if (!parsedOpportunityId.success) {
    return validationErrorResponse(parsedOpportunityId.error)
  }

  if (!parsedSupplierId.success) {
    return validationErrorResponse(parsedSupplierId.error)
  }

  try {
    const removed = await unlinkSupplierFromOpportunity(
      db,
      opportunityId,
      supplierId
    )

    if (!removed) {
      return notFoundResponse("Supplier link not found.")
    }

    return noContentResponse()
  } catch {
    return internalErrorResponse()
  }
}
