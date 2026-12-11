import { sql } from "drizzle-orm"

import type { Database } from "@/lib/db/client"
import { jsonResponse } from "@/lib/api/responses"

/** One database round trip. Used by the public health route and by the
 * administrator system status, so the two checks cannot drift apart. */
export async function checkDatabaseHealth(db: Database): Promise<boolean> {
  try {
    await db.execute(sql`select 1`)

    return true
  } catch {
    return false
  }
}

/**
 * Liveness plus database readiness. The response never includes the database
 * host, user, error text or any other connection detail.
 */
export async function healthResponse(db: Database): Promise<Response> {
  const healthy = await checkDatabaseHealth(db)

  return healthy
    ? jsonResponse({ status: "ok", db: "ok" })
    : jsonResponse({ status: "error", db: "error" }, 503)
}
