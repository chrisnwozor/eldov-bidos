import { z } from "zod"

/**
 * Audit trail vocabulary and query contract.
 *
 * Pure module: no database, React or browser imports. The database table and
 * the API handlers use these types, and the tests can use them without a
 * server.
 *
 * `export` is the one action beyond the material write actions: reading data
 * out of the workspace is a recorded administrator action in round 3.
 */
export const auditActions = [
  "create",
  "update",
  "archive",
  "restore",
  "delete",
  "deactivate",
  "link",
  "unlink",
  "status-change",
  "export",
] as const

export type AuditAction = (typeof auditActions)[number]

export const auditEntityTypes = [
  "opportunity",
  "compliance_document",
  "supplier",
  "contract",
  "milestone",
  "task",
] as const

export type AuditEntityType = (typeof auditEntityTypes)[number]

/** Human labels for the Activity filter and rows. */
export const auditEntityTypeLabels: Record<AuditEntityType, string> = {
  opportunity: "Opportunity",
  compliance_document: "Compliance document",
  supplier: "Supplier",
  contract: "Contract",
  milestone: "Milestone",
  task: "Task",
}

export const auditActionLabels: Record<AuditAction, string> = {
  create: "Create",
  update: "Update",
  archive: "Archive",
  restore: "Restore",
  delete: "Delete",
  deactivate: "Deactivate",
  link: "Link",
  unlink: "Unlink",
  "status-change": "Status change",
  export: "Export",
}

export const MAX_AUDIT_ENTITY_LABEL_LENGTH = 200
export const MAX_AUDIT_SUMMARY_LENGTH = 500

/** What a write handler passes to the audit writer. Never a full payload. */
export type AuditEventInput = {
  actorEmail: string
  action: AuditAction
  entityType: AuditEntityType
  entityId: string
  entityLabel: string
  summary: string
}

/** One stored audit event, as the Activity API returns it. */
export type AuditEventRecord = {
  id: string
  occurredAt: string
  actorEmail: string
  action: AuditAction
  entityType: AuditEntityType
  entityId: string
  entityLabel: string
  summary: string
}

/**
 * Trim and cap free text before it is stored. Audit rows hold short labels and
 * summaries, never request bodies, tokens or document contents.
 */
export function truncateAuditText(value: string, maxLength: number): string {
  const trimmed = value.trim().replace(/\s+/g, " ")

  if (trimmed.length === 0) {
    return ""
  }

  return trimmed.length > maxLength
    ? `${trimmed.slice(0, Math.max(0, maxLength - 1))}…`
    : trimmed
}

/**
 * Build a readable entity label from the best available values. The first
 * non-empty value wins.
 */
export function pickEntityLabel(...values: readonly (string | null | undefined)[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) {
      return truncateAuditText(value, MAX_AUDIT_ENTITY_LABEL_LENGTH)
    }
  }

  return ""
}

const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected a YYYY-MM-DD date")
  .refine(
    (value) => !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)),
    "Expected a real calendar date"
  )

/** Query string contract for `GET /api/admin/audit-events`. */
export const auditActivityQuerySchema = z.object({
  entityType: z.enum(auditEntityTypes).optional(),
  actor: z.string().trim().max(200).optional(),
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})

export type AuditActivityQuery = z.infer<typeof auditActivityQuerySchema>

export type AuditActivityFilters = AuditActivityQuery & {
  total: number
  events: AuditEventRecord[]
}
