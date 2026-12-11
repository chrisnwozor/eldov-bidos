import { auth } from "@/auth"
import type { Database } from "@/lib/db/client"
import type { ExportDatasetId } from "@/lib/admin/export-datasets"
import { getExportDataset } from "@/lib/admin/export-datasets"
import { buildExportCsv } from "@/lib/admin/exports"
import { auditActivityQuerySchema } from "@/lib/audit-log"
import { getAdminEmails, isAdminEmail } from "@/lib/auth/admin"
import { getAllowedEmails, isEmailAllowed, normalizeEmail } from "@/lib/auth/allow-list"
import type { ApiActor } from "@/lib/auth/actor"
import {
  errorResponse,
  internalErrorResponse,
  jsonResponse,
  validationErrorResponse,
} from "@/lib/api/responses"
import { listAuditEventRecords, recordAuditEvent } from "@/lib/db/audit"
import { readSystemStatus } from "@/lib/admin/system-status"

/**
 * Administrator request handlers.
 *
 * Every handler here is administrator-only. The route files call
 * `requireAdminApiSession` first, and these functions assume that check passed.
 */

export type ApiActorResult = { actor: ApiActor } | { response: Response }

/**
 * Resolve the signed-in actor and require administrator access.
 *
 * 401 for an anonymous or no-longer allow-listed request, 403 for an allowed
 * user who is not on ADMIN_EMAILS.
 */
export async function requireAdminApiActor(): Promise<ApiActorResult> {
  const session = await auth()
  const email = normalizeEmail(session?.user?.email)

  if (!email || !isEmailAllowed(email, getAllowedEmails())) {
    return { response: errorResponse(401, "Authentication required.") }
  }

  if (!isAdminEmail(email, getAdminEmails())) {
    return { response: errorResponse(403, "Administrator access required.") }
  }

  return { actor: { email } }
}

export async function requireAdminApiSession(): Promise<Response | null> {
  const result = await requireAdminApiActor()

  return "response" in result ? result.response : null
}

export async function auditEventsResponse(
  db: Database,
  request: Request
): Promise<Response> {
  const url = new URL(request.url)
  const parsed = auditActivityQuerySchema.safeParse({
    entityType: url.searchParams.get("entityType") ?? undefined,
    actor: url.searchParams.get("actor") ?? undefined,
    from: url.searchParams.get("from") ?? undefined,
    to: url.searchParams.get("to") ?? undefined,
    page: url.searchParams.get("page") ?? undefined,
    pageSize: url.searchParams.get("pageSize") ?? undefined,
  })

  if (!parsed.success) {
    return validationErrorResponse(parsed.error)
  }

  try {
    const { events, total } = await listAuditEventRecords(db, parsed.data)

    return jsonResponse({
      events,
      total,
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
    })
  } catch {
    return internalErrorResponse()
  }
}

export async function systemStatusResponse(db: Database): Promise<Response> {
  try {
    return jsonResponse(await readSystemStatus(db))
  } catch {
    return internalErrorResponse()
  }
}

export async function exportCsvResponse(
  db: Database,
  datasetId: ExportDatasetId,
  actor: ApiActor
): Promise<Response> {
  const dataset = getExportDataset(datasetId)
  let csv: { content: string; fileName: string }

  try {
    csv = await buildExportCsv(db, datasetId)
  } catch {
    return internalErrorResponse()
  }

  await recordAuditEvent(db, {
    actorEmail: actor.email,
    action: "export",
    entityType: dataset.entityType,
    entityId: `export-${datasetId}`,
    entityLabel: dataset.label,
    summary: `Exported ${dataset.label} as CSV.`,
  })

  return new Response(csv.content, {
    status: 200,
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${csv.fileName}"`,
      "cache-control": "no-store",
    },
  })
}
