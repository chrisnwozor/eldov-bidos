import { z } from "zod"
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres"
import { Pool } from "pg"

import { databaseSchema } from "@/lib/db/schema"

/**
 * Server-only database access.
 *
 * `DATABASE_URL` must never be a `NEXT_PUBLIC_*` variable: its value would be
 * shipped to the browser. This module is imported only by route handlers,
 * startup instrumentation and scripts.
 */

const serverEnvironmentSchema = z.object({
  DATABASE_URL: z
    .string()
    .trim()
    .min(1, "DATABASE_URL is required")
    .regex(
      /^postgres(ql)?:\/\//,
      "DATABASE_URL must be a postgres:// or postgresql:// connection string"
    ),
  DATABASE_SSL: z.enum(["true", "false"]).default("false"),
  DATABASE_SSL_REJECT_UNAUTHORIZED: z
    .enum(["true", "false"])
    .default("true"),
  RUN_MIGRATIONS_ON_START: z.enum(["true", "false"]).default("false"),
})

export type ServerEnvironment = z.infer<typeof serverEnvironmentSchema>

export type Database = NodePgDatabase<typeof databaseSchema>

type DatabaseHandle = {
  pool: Pool
  db: Database
}

type GlobalWithDatabase = typeof globalThis & {
  __eldovBidosDatabase?: DatabaseHandle
}

const globalForDatabase = globalThis as GlobalWithDatabase

export function readServerEnvironment(
  source: NodeJS.ProcessEnv = process.env
): ServerEnvironment {
  const result = serverEnvironmentSchema.safeParse({
    DATABASE_URL: source.DATABASE_URL,
    DATABASE_SSL: source.DATABASE_SSL,
    DATABASE_SSL_REJECT_UNAUTHORIZED:
      source.DATABASE_SSL_REJECT_UNAUTHORIZED,
    RUN_MIGRATIONS_ON_START: source.RUN_MIGRATIONS_ON_START,
  })

  if (!result.success) {
    throw new Error(
      `Invalid server environment configuration: ${result.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join(", ")}`
    )
  }

  return result.data
}

/**
 * Create or reuse the connection pool. SSL is optional because Azure Database
 * for PostgreSQL requires it while a local development server usually does not.
 */
export function getDatabase(): Database {
  if (globalForDatabase.__eldovBidosDatabase) {
    return globalForDatabase.__eldovBidosDatabase.db
  }

  const environment = readServerEnvironment()
  const pool = new Pool({
    connectionString: environment.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ssl:
      environment.DATABASE_SSL === "true"
        ? {
            rejectUnauthorized:
              environment.DATABASE_SSL_REJECT_UNAUTHORIZED === "true",
          }
        : undefined,
  })

  // Idle connections can emit errors. Without a listener Node would crash the
  // process. Do not log the error: it can contain connection details.
  pool.on("error", () => {
    // Request paths surface the failure as a generic 500 response.
  })

  const db = drizzle(pool, { schema: databaseSchema })

  globalForDatabase.__eldovBidosDatabase = { pool, db }

  return db
}

export function getPool(): Pool {
  getDatabase()
  const handle = globalForDatabase.__eldovBidosDatabase

  if (!handle) {
    throw new Error("Database pool was not created.")
  }

  return handle.pool
}

export async function closeDatabase(): Promise<void> {
  const handle = globalForDatabase.__eldovBidosDatabase

  globalForDatabase.__eldovBidosDatabase = undefined

  if (handle) {
    await handle.pool.end()
  }
}
