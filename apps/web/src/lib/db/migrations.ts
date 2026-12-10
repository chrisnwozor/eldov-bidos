import fs from "node:fs"
import path from "node:path"

import { drizzle } from "drizzle-orm/node-postgres"
import { migrate } from "drizzle-orm/node-postgres/migrator"

import { getPool, readServerEnvironment } from "@/lib/db/client"
import { databaseSchema } from "@/lib/db/schema"

/**
 * Advisory lock key for startup migrations. Two replicas can start at the same
 * time; the second waits, then sees the applied migration journal and skips the
 * already-applied SQL.
 */
export const MIGRATION_ADVISORY_LOCK_ID = 726_318_227

const RELATIVE_MIGRATION_FOLDERS = [
  "drizzle",
  "apps/web/drizzle",
  ".next/standalone/apps/web/drizzle",
]

/**
 * Find the generated SQL migrations in development, in the repository root and
 * in the Next.js standalone output. Returns an absolute path.
 */
export function resolveMigrationsFolder(
  cwd: string = process.cwd(),
  serverDirectory: string | undefined = typeof __dirname === "string"
    ? __dirname
    : undefined
): string {
  const candidates = RELATIVE_MIGRATION_FOLDERS.map((folder) =>
    path.resolve(cwd, folder)
  )

  if (serverDirectory) {
    const bundledDirectory = path.resolve(serverDirectory, "../..")
    candidates.push(path.join(bundledDirectory, "drizzle"))
  }

  const match = candidates.find((candidate) =>
    fs.existsSync(path.join(candidate, "meta", "_journal.json"))
  )

  if (!match) {
    throw new Error(
      "Database migration files were not found. Expected a drizzle folder with meta/_journal.json."
    )
  }

  return match
}

/**
 * Apply pending startup migrations when `RUN_MIGRATIONS_ON_START=true`.
 * A Postgres advisory lock serializes concurrent replicas.
 */
export async function runStartupMigrations(
  migrationsFolder: string = resolveMigrationsFolder()
): Promise<boolean> {
  const environment = readServerEnvironment()

  if (environment.RUN_MIGRATIONS_ON_START !== "true") {
    return false
  }

  const pool = getPool()
  const client = await pool.connect()
  const db = drizzle(client, { schema: databaseSchema })
  let migrationError: Error | null = null

  try {
    await client.query("select pg_advisory_lock($1)", [
      MIGRATION_ADVISORY_LOCK_ID,
    ])
    await migrate(db, { migrationsFolder })
  } catch (error) {
    migrationError = error instanceof Error ? error : new Error("Migration failed.")
    throw migrationError
  } finally {
    try {
      await client.query("select pg_advisory_unlock($1)", [
        MIGRATION_ADVISORY_LOCK_ID,
      ])
    } finally {
      client.release(migrationError ?? undefined)
    }
  }

  return true
}
