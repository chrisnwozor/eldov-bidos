import path from "node:path"

import { PGlite } from "@electric-sql/pglite"
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite"
import { migrate } from "drizzle-orm/pglite/migrator"

import type { Database } from "@/lib/db/client"
import { databaseSchema } from "@/lib/db/schema"

export type TestDatabase = {
  db: Database
  pgliteDb: PgliteDatabase<typeof databaseSchema>
  client: PGlite
  migrationsFolder: string
}

/**
 * In-process Postgres for tests. PGlite runs Postgres in WebAssembly, so the
 * suites need no Docker daemon and no network connection.
 */
export async function createTestDatabase(): Promise<TestDatabase> {
  const client = new PGlite()
  const pgliteDb = drizzle(client, { schema: databaseSchema })
  const migrationsFolder = path.resolve(process.cwd(), "drizzle")

  await migrate(pgliteDb, { migrationsFolder })

  // Both drivers expose the same Postgres query builder. The result-handler
  // types differ per driver, so the test boundary converts once.
  return {
    db: pgliteDb as unknown as Database,
    pgliteDb,
    client,
    migrationsFolder,
  }
}
