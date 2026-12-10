import { defineConfig } from "drizzle-kit"

/**
 * drizzle-kit configuration.
 *
 * `generate` reads the TypeScript schema and writes SQL into `drizzle/`.
 * `push` is intentionally not used: the app ships versioned SQL migrations.
 */
export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  strict: true,
  verbose: true,
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      "postgresql://postgres:postgres@localhost:5432/eldov_bidos",
  },
})
