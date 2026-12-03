// Runs once when the server starts. With RUN_MIGRATIONS=true the app brings the
// database schema up to date before serving traffic (handy on ECS / App Runner).
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.RUN_MIGRATIONS !== "true") return;
  const { runMigrations } = await import("./db/migrate");
  await runMigrations();
  console.info("[startup] database migrations applied");
}
