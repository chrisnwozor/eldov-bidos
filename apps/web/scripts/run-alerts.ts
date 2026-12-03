// Runs the daily alert job from the command line.
//   npm run job:alerts            -> sends the email (console driver locally)
//   npm run job:alerts -- --dry   -> only shows what would be sent
import { runAlertJob } from "../src/lib/jobs/alerts";

const dryRun = process.argv.includes("--dry");

runAlertJob({ dryRun })
  .then((result) => {
    console.info(JSON.stringify(result, null, 2));
    process.exit(0);
  })
  .catch((error: unknown) => {
    console.error("Alert job failed:", error);
    process.exit(1);
  });
