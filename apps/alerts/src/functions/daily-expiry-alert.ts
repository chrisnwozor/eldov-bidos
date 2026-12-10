import { app, type InvocationContext } from "@azure/functions"

import { runExpiryAlert } from "../job"
import { readAlertSchedule } from "../settings"

/**
 * Daily compliance document expiry check. The schedule is an NCRONTAB
 * expression from the app setting ALERT_SCHEDULE (default 12:00 UTC).
 */
app.timer("dailyExpiryAlert", {
  schedule: readAlertSchedule(),
  handler: async (_timer: unknown, context: InvocationContext): Promise<void> => {
    const result = await runExpiryAlert(context)

    context.log(`Daily expiry alert finished with status "${result.status}".`)
  },
})
