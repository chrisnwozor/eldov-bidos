import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";

export type AppSettings = typeof schema.settings.$inferSelect;

/** Loads the single settings row, creating it with defaults the first time. */
export async function getSettings(): Promise<AppSettings> {
  const db = getDb();
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.id, 1)).limit(1);
  if (row) return row;
  const [created] = await db
    .insert(schema.settings)
    .values({ id: 1 })
    .onConflictDoNothing()
    .returning();
  if (created) return created;
  const [again] = await db.select().from(schema.settings).where(eq(schema.settings.id, 1)).limit(1);
  return again;
}

export async function recordAudit(event: {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
}): Promise<void> {
  await getDb().insert(schema.auditEvents).values({
    actorId: event.actorId,
    action: event.action,
    entityType: event.entityType,
    entityId: event.entityId ?? null,
    summary: event.summary,
  });
}
