import type { InvocationContext } from "@azure/functions"
import type { ExpiryTrackedDocument } from "compliance-rules"

import {
  createDatabasePool,
  poolQueryable,
  readComplianceDocuments,
} from "./db"
import { createEmailClient, sendSummaryEmail } from "./email"
import {
  parseAlertSettings,
  type AlertSettings,
  type EmailDeliverySettings,
} from "./settings"
import {
  buildExpirySummary,
  type ExpiryCounts,
  type ExpirySummary,
} from "./summary"

/**
 * One alert run: validate settings, read the compliance documents, build the
 * summary and send at most one email.
 *
 * The job fails closed. Missing settings, a failed read or a failed send never
 * produce a partial email, and no log line contains a secret, a connection
 * string or a full email address.
 */

export type AlertRunStatus =
  | "sent"
  | "skipped-empty"
  | "skipped-not-configured"
  | "failed"

export type AlertRunResult = {
  status: AlertRunStatus
  emailSent: boolean
  counts: ExpiryCounts
}

export type AlertLogger = {
  info: (message: string) => void
  error: (message: string) => void
}

export type ExpiryAlertDependencies = {
  source?: NodeJS.ProcessEnv
  readDocuments: (settings: AlertSettings) => Promise<ExpiryTrackedDocument[]>
  sendEmail: (
    settings: EmailDeliverySettings,
    summary: ExpirySummary
  ) => Promise<void>
  now?: Date
  log: AlertLogger
}

export const emptyExpiryCounts: ExpiryCounts = {
  expired: 0,
  within7: 0,
  within14: 0,
  within30: 0,
  total: 0,
}

export async function executeExpiryAlert(
  dependencies: ExpiryAlertDependencies
): Promise<AlertRunResult> {
  const parsed = parseAlertSettings(dependencies.source)

  if (!parsed.ok) {
    dependencies.log.error(
      `Expiry alert did not run: ${parsed.problems.join("; ")}.`
    )

    return {
      status: "skipped-not-configured",
      emailSent: false,
      counts: emptyExpiryCounts,
    }
  }

  const settings = parsed.settings

  if (!settings.email) {
    dependencies.log.error(
      `Expiry alert did not send an email: ${settings.emailProblems.join("; ")}.`
    )

    return {
      status: "skipped-not-configured",
      emailSent: false,
      counts: emptyExpiryCounts,
    }
  }

  let documents: ExpiryTrackedDocument[]

  try {
    documents = await dependencies.readDocuments(settings)
  } catch {
    dependencies.log.error(
      "Expiry alert did not run: compliance documents could not be read."
    )

    return {
      status: "failed",
      emailSent: false,
      counts: emptyExpiryCounts,
    }
  }

  const summary = buildExpirySummary(documents, {
    today: dependencies.now ?? new Date(),
    appUrl: settings.appUrl,
  })

  if (!summary.hasDocuments && !settings.sendWhenEmpty) {
    dependencies.log.info(
      "Expiry alert skipped: no compliance document is expired or expiring within 30 days."
    )

    return {
      status: "skipped-empty",
      emailSent: false,
      counts: summary.counts,
    }
  }

  try {
    await dependencies.sendEmail(settings.email, summary)
  } catch {
    dependencies.log.error("Expiry alert email could not be sent.")

    return {
      status: "failed",
      emailSent: false,
      counts: summary.counts,
    }
  }

  const recipientCount = settings.email.recipients.length

  dependencies.log.info(
    `Expiry alert email sent to ${recipientCount} recipient(s): ${summary.counts.expired} expired, ${summary.counts.within7} within 7 days, ${summary.counts.within14} within 14 days, ${summary.counts.within30} within 30 days.`
  )

  return {
    status: "sent",
    emailSent: true,
    counts: summary.counts,
  }
}

/**
 * Production entry point for both triggers. Creates a short-lived database
 * pool and email client for this run only.
 */
export async function runExpiryAlert(
  context: InvocationContext
): Promise<AlertRunResult> {
  return executeExpiryAlert({
    source: process.env,
    now: new Date(),
    log: {
      info: (message) => context.log(message),
      error: (message) => context.error(message),
    },
    readDocuments: async (settings) => {
      const pool = createDatabasePool(settings)

      try {
        return await readComplianceDocuments(poolQueryable(pool))
      } finally {
        await pool.end().catch(() => undefined)
      }
    },
    sendEmail: async (emailSettings, summary) => {
      const client = createEmailClient(emailSettings.connectionString)

      await sendSummaryEmail(client, emailSettings, summary)
    },
  })
}
