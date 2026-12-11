import { and, count, desc, eq, gte, lt, sql } from "drizzle-orm"

import type {
  AuditActivityQuery,
  AuditEventInput,
  AuditEventRecord,
} from "@/lib/audit-log"
import {
  MAX_AUDIT_ENTITY_LABEL_LENGTH,
  MAX_AUDIT_SUMMARY_LENGTH,
  truncateAuditText,
} from "@/lib/audit-log"
import type { Database } from "@/lib/db/client"
import { auditEvents } from "@/lib/db/schema"

/**
 * Audit event storage.
 *
 * Rows hold an actor, an action, an entity reference and a short summary.
 * They never hold request bodies, credentials, tokens or document contents.
 */

const MILLISECONDS_PER_DAY = 86_400_000

function toRecord(row: typeof auditEvents.$inferSelect): AuditEventRecord {
  return {
    id: row.id,
    occurredAt: row.occurredAt.toISOString(),
    actorEmail: row.actorEmail,
    action: row.action,
    entityType: row.entityType,
    entityId: row.entityId,
    entityLabel: row.entityLabel,
    summary: row.summary,
  }
}

function dayStartUtc(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00.000Z`)
}

/**
 * Write one audit event in the same request as the change it describes.
 *
 * A failed audit insert must not fail the business write, so an error is
 * swallowed. The summary is shortened, and only values the caller already
 * chose are stored.
 */
export async function recordAuditEvent(
  db: Database,
  input: AuditEventInput
): Promise<void> {
  try {
    await db.insert(auditEvents).values({
      id: crypto.randomUUID(),
      actorEmail: input.actorEmail.trim().toLowerCase(),
      action: input.action,
      entityType: input.entityType,
      entityId: truncateAuditText(input.entityId, MAX_AUDIT_ENTITY_LABEL_LENGTH),
      entityLabel: truncateAuditText(
        input.entityLabel,
        MAX_AUDIT_ENTITY_LABEL_LENGTH
      ),
      summary: truncateAuditText(input.summary, MAX_AUDIT_SUMMARY_LENGTH),
    })
  } catch {
    // The change itself succeeded. The audit write is best effort so a problem
    // in the audit table cannot block bid operations.
  }
}

/** Filter and page the audit trail, newest first. */
export async function listAuditEventRecords(
  db: Database,
  query: AuditActivityQuery
): Promise<{ events: AuditEventRecord[]; total: number }> {
  const conditions = []

  if (query.entityType) {
    conditions.push(eq(auditEvents.entityType, query.entityType))
  }

  if (query.actor) {
    const actor = query.actor.trim().toLowerCase()

    if (actor.length > 0) {
      conditions.push(
        eq(sql`lower(${auditEvents.actorEmail})`, sql`${actor}`)
      )
    }
  }

  if (query.from) {
    conditions.push(gte(auditEvents.occurredAt, dayStartUtc(query.from)))
  }

  if (query.to) {
    conditions.push(
      lt(
        auditEvents.occurredAt,
        new Date(dayStartUtc(query.to).getTime() + MILLISECONDS_PER_DAY)
      )
    )
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined
  const offset = (query.page - 1) * query.pageSize
  const [rows, [totalRow]] = await Promise.all([
    db
      .select()
      .from(auditEvents)
      .where(where)
      .orderBy(desc(auditEvents.occurredAt), desc(auditEvents.id))
      .limit(query.pageSize)
      .offset(offset),
    db.select({ value: count() }).from(auditEvents).where(where),
  ])

  return {
    events: rows.map(toRecord),
    total: totalRow?.value ?? 0,
  }
}
