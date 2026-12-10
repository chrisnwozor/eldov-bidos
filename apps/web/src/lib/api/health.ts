import { sql } from "drizzle-orm"

import type { Database } from "@/lib/db/client"
import { jsonResponse } from "@/lib/api/responses"

/**
 * Liveness plus database readiness. The response never includes the database
 * host, user, error text or any other connection detail.
 */
export async function healthResponse(db: Database): Promise<Response> {
  try {
    await db.execute(sql`select 1`)

    return jsonResponse({ status: "ok", db: "ok" })
  } catch {
    return jsonResponse({ status: "error", db: "error" }, 503)
  }
}
