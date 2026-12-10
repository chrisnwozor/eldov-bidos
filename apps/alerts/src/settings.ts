import { z } from "zod"

/**
 * Alert settings, validated with Zod.
 *
 * Every value comes from an Azure Functions app setting. Problems are reported
 * by field name only: never include a connection string, an access key or a
 * full email address in a message or a log line.
 */

export const defaultAlertSchedule = "0 0 12 * * *"

const booleanFlag = z.enum(["true", "false"])

const scheduleSchema = z
  .string()
  .trim()
  .regex(
    /^\S+(\s+\S+){5}$/,
    "ALERT_SCHEDULE must be a six-part NCRONTAB expression"
  )

const emailAddressSchema = z.email()

const coreSchema = z.object({
  DATABASE_SSL: booleanFlag.default("false"),
  ALERT_SEND_WHEN_EMPTY: booleanFlag.default("false"),
  ALERT_SCHEDULE: scheduleSchema.default(defaultAlertSchedule),
  APP_URL: z.url().default("http://localhost:3000"),
})

export type EmailDeliverySettings = {
  connectionString: string
  senderAddress: string
  recipients: string[]
}

export type AlertSettings = {
  databaseUrl: string
  databaseSsl: boolean
  appUrl: string
  schedule: string
  sendWhenEmpty: boolean
  email: EmailDeliverySettings | null
  emailProblems: string[]
}

export type AlertSettingsResult =
  | { ok: true; settings: AlertSettings }
  | { ok: false; problems: string[] }

type ValidationIssue = {
  path: PropertyKey[]
  message: string
}

function describeIssue(issue: ValidationIssue): string {
  const field = issue.path.join(".") || "settings"

  return `${field}: ${issue.message}`
}

function splitRecipients(value: string | undefined): string[] {
  const seen = new Set<string>()
  const recipients: string[] = []

  for (const entry of (value ?? "").split(",")) {
    const address = entry.trim()

    if (!address) {
      continue
    }

    const key = address.toLowerCase()

    if (!seen.has(key)) {
      seen.add(key)
      recipients.push(address)
    }
  }

  return recipients
}

function readEmailSettings(source: NodeJS.ProcessEnv): {
  email: EmailDeliverySettings | null
  problems: string[]
} {
  const problems: string[] = []
  const connectionString = source.ACS_CONNECTION_STRING?.trim() ?? ""
  const senderAddress = source.ALERT_SENDER_ADDRESS?.trim() ?? ""
  const recipients = splitRecipients(source.ALERT_RECIPIENTS)

  if (!connectionString) {
    problems.push("ACS_CONNECTION_STRING is not set")
  }

  if (!senderAddress) {
    problems.push("ALERT_SENDER_ADDRESS is not set")
  } else if (!emailAddressSchema.safeParse(senderAddress).success) {
    problems.push("ALERT_SENDER_ADDRESS is not a valid email address")
  }

  if (recipients.length === 0) {
    problems.push("ALERT_RECIPIENTS is not set or empty")
  } else if (
    recipients.some((address) => !emailAddressSchema.safeParse(address).success)
  ) {
    problems.push("ALERT_RECIPIENTS contains an invalid email address")
  }

  if (problems.length > 0) {
    return { email: null, problems }
  }

  return {
    email: { connectionString, senderAddress, recipients },
    problems: [],
  }
}

export function parseAlertSettings(
  source: NodeJS.ProcessEnv = process.env
): AlertSettingsResult {
  const problems: string[] = []
  const databaseUrl = source.DATABASE_URL?.trim() ?? ""

  if (!databaseUrl) {
    problems.push("DATABASE_URL is not set")
  } else if (!/^postgres(ql)?:\/\//.test(databaseUrl)) {
    problems.push(
      "DATABASE_URL must be a postgres:// or postgresql:// connection string"
    )
  }

  const parsed = coreSchema.safeParse({
    DATABASE_SSL: source.DATABASE_SSL?.trim() || undefined,
    ALERT_SEND_WHEN_EMPTY: source.ALERT_SEND_WHEN_EMPTY?.trim() || undefined,
    ALERT_SCHEDULE: source.ALERT_SCHEDULE?.trim() || undefined,
    APP_URL: source.APP_URL?.trim() || undefined,
  })

  if (!parsed.success) {
    problems.push(...parsed.error.issues.map(describeIssue))
  }

  if (problems.length > 0 || !parsed.success) {
    return { ok: false, problems }
  }

  const email = readEmailSettings(source)

  return {
    ok: true,
    settings: {
      databaseUrl,
      databaseSsl: parsed.data.DATABASE_SSL === "true",
      appUrl: parsed.data.APP_URL.replace(/\/+$/, ""),
      schedule: parsed.data.ALERT_SCHEDULE,
      sendWhenEmpty: parsed.data.ALERT_SEND_WHEN_EMPTY === "true",
      email: email.email,
      emailProblems: email.problems,
    },
  }
}

/**
 * The NCRONTAB schedule for the timer trigger. An invalid value falls back to
 * the default so the function app can still start and the manual trigger can be
 * used to diagnose the configuration.
 */
export function readAlertSchedule(
  source: NodeJS.ProcessEnv = process.env
): string {
  const value = source.ALERT_SCHEDULE?.trim()

  if (!value) {
    return defaultAlertSchedule
  }

  const parsed = scheduleSchema.safeParse(value)

  if (!parsed.success) {
    console.warn(
      "ALERT_SCHEDULE is not a valid six-part NCRONTAB expression. Using the default schedule."
    )

    return defaultAlertSchedule
  }

  return parsed.data
}
