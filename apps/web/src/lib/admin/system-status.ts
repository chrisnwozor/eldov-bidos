import { sql } from "drizzle-orm"

import type { Database } from "@/lib/db/client"
import { checkDatabaseHealth } from "@/lib/api/health"

/**
 * Read-only system status for the Administration page.
 *
 * The response contains a health flag, a migration count, the app version and
 * the active data source. It never contains the database host, user,
 * connection string or error text.
 */

export type SystemStatus = {
  status: "ok" | "error"
  database: "ok" | "error"
  appliedMigrations: number | null
  appVersion: string
  dataSource: "local" | "api"
}

export const UNKNOWN_APP_VERSION = "unknown"

export function readAppVersion(
  source: NodeJS.ProcessEnv = process.env
): string {
  const version = source.APP_VERSION?.trim()

  return version && version.length > 0 ? version : UNKNOWN_APP_VERSION
}

export function readDataSource(
  source: NodeJS.ProcessEnv = process.env
): "local" | "api" {
  return source.NEXT_PUBLIC_DATA_SOURCE === "api" ? "api" : "local"
}

/**
 * Count the migrations recorded in the Drizzle journal. Returns null when the
 * journal table is missing, for example before the first migration run.
 */
export async function getAppliedMigrationCount(
  db: Database
): Promise<number | null> {
  try {
    const result = await db.execute<{ count: number | string }>(
      sql`select count(*)::int as count from drizzle.__drizzle_migrations`
    )
    const value = result.rows[0]?.count

    if (typeof value === "number") {
      return value
    }

    if (typeof value === "string") {
      const parsed = Number.parseInt(value, 10)

      return Number.isNaN(parsed) ? null : parsed
    }

    return null
  } catch {
    return null
  }
}

export async function readSystemStatus(
  db: Database,
  source: NodeJS.ProcessEnv = process.env
): Promise<SystemStatus> {
  const healthy = await checkDatabaseHealth(db)
  const appliedMigrations = healthy ? await getAppliedMigrationCount(db) : null

  return {
    status: healthy ? "ok" : "error",
    database: healthy ? "ok" : "error",
    appliedMigrations,
    appVersion: readAppVersion(source),
    dataSource: readDataSource(source),
  }
}
