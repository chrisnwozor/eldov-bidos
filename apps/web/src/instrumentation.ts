/**
 * Next.js startup instrumentation.
 *
 * Pending SQL migrations run only on the Node.js runtime, and only when
 * `RUN_MIGRATIONS_ON_START=true`. The migration runner takes a Postgres
 * advisory lock, so two replicas cannot migrate at the same time.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return
  }

  if (process.env.RUN_MIGRATIONS_ON_START !== "true") {
    return
  }

  const { runStartupMigrations } = await import("@/lib/db/migrations")

  try {
    await runStartupMigrations()
    console.info("Database migrations are up to date.")
  } catch {
    // Do not log connection details or SQL. A thrown error stops the start.
    console.error("Database startup migrations failed.")
    throw new Error("Database startup migrations failed.")
  }
}
