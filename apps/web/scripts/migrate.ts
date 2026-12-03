import { runMigrations } from "../src/db/migrate";

runMigrations()
  .then(() => {
    console.info("Migrations applied.");
    process.exit(0);
  })
  .catch((error: unknown) => {
    console.error("Migration failed:", error);
    process.exit(1);
  });
