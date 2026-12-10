import { afterEach, describe, expect, it, vi } from "vitest"

import {
  defaultAlertSchedule,
  parseAlertSettings,
  readAlertSchedule,
} from "../settings"

const validSource: NodeJS.ProcessEnv = {
  DATABASE_URL: "postgresql://user:password@localhost:5432/eldov_bidos",
  ACS_CONNECTION_STRING:
    "endpoint=https://eldov.communication.azure.com/;accesskey=super-secret-key",
  ALERT_SENDER_ADDRESS: "DoNotReply@eldov.example",
  ALERT_RECIPIENTS: "ops@eldov.example, lead@eldov.example",
  APP_URL: "https://bidos.example.com/",
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe("parseAlertSettings", () => {
  it("applies the defaults for optional settings", () => {
    const result = parseAlertSettings({ ...validSource, APP_URL: undefined })

    expect(result.ok).toBe(true)

    if (!result.ok) {
      return
    }

    expect(result.settings.schedule).toBe(defaultAlertSchedule)
    expect(result.settings.sendWhenEmpty).toBe(false)
    expect(result.settings.databaseSsl).toBe(false)
    expect(result.settings.appUrl).toBe("http://localhost:3000")
  })

  it("parses recipients, trims spaces and removes duplicates", () => {
    const result = parseAlertSettings({
      ...validSource,
      ALERT_RECIPIENTS:
        "ops@eldov.example, OPS@eldov.example,lead@eldov.example",
    })

    expect(result.ok).toBe(true)

    if (!result.ok) {
      return
    }

    expect(result.settings.email?.recipients).toEqual([
      "ops@eldov.example",
      "lead@eldov.example",
    ])
    expect(result.settings.appUrl).toBe("https://bidos.example.com")
  })

  it("fails closed when the recipients setting is missing", () => {
    const result = parseAlertSettings({
      ...validSource,
      ALERT_RECIPIENTS: undefined,
    })

    expect(result.ok).toBe(true)

    if (!result.ok) {
      return
    }

    expect(result.settings.email).toBeNull()
    expect(result.settings.emailProblems).toContain(
      "ALERT_RECIPIENTS is not set or empty"
    )
  })

  it("fails closed when the ACS connection string is missing", () => {
    const result = parseAlertSettings({
      ...validSource,
      ACS_CONNECTION_STRING: undefined,
    })

    expect(result.ok).toBe(true)

    if (!result.ok) {
      return
    }

    expect(result.settings.email).toBeNull()
    expect(result.settings.emailProblems).toContain(
      "ACS_CONNECTION_STRING is not set"
    )
  })

  it("fails closed when the sender address is missing", () => {
    const result = parseAlertSettings({
      ...validSource,
      ALERT_SENDER_ADDRESS: undefined,
    })

    expect(result.ok).toBe(true)

    if (!result.ok) {
      return
    }

    expect(result.settings.email).toBeNull()
    expect(result.settings.emailProblems).toContain(
      "ALERT_SENDER_ADDRESS is not set"
    )
  })

  it("fails closed when a recipient is not a valid address", () => {
    const result = parseAlertSettings({
      ...validSource,
      ALERT_RECIPIENTS: "ops@eldov.example,not-an-address",
    })

    expect(result.ok).toBe(true)

    if (!result.ok) {
      return
    }

    expect(result.settings.email).toBeNull()
    expect(result.settings.emailProblems).toContain(
      "ALERT_RECIPIENTS contains an invalid email address"
    )
  })

  it("reports a missing DATABASE_URL without leaking values", () => {
    const result = parseAlertSettings({ ...validSource, DATABASE_URL: undefined })

    expect(result.ok).toBe(false)

    if (result.ok) {
      return
    }

    expect(result.problems).toContain("DATABASE_URL is not set")
    expect(result.problems.join(" ")).not.toContain("super-secret-key")
  })

  it("rejects a DATABASE_URL that is not a PostgreSQL connection string", () => {
    const result = parseAlertSettings({
      ...validSource,
      DATABASE_URL: "mysql://user:password@localhost:3306/db",
    })

    expect(result.ok).toBe(false)
  })

  it("honours DATABASE_SSL and ALERT_SEND_WHEN_EMPTY", () => {
    const result = parseAlertSettings({
      ...validSource,
      DATABASE_SSL: "true",
      ALERT_SEND_WHEN_EMPTY: "true",
    })

    expect(result.ok).toBe(true)

    if (!result.ok) {
      return
    }

    expect(result.settings.databaseSsl).toBe(true)
    expect(result.settings.sendWhenEmpty).toBe(true)
  })

  it("rejects an invalid boolean setting", () => {
    const result = parseAlertSettings({ ...validSource, DATABASE_SSL: "yes" })

    expect(result.ok).toBe(false)

    if (result.ok) {
      return
    }

    expect(result.problems.join(" ")).toContain("DATABASE_SSL")
  })

  it("rejects an invalid APP_URL", () => {
    const result = parseAlertSettings({ ...validSource, APP_URL: "not-a-url" })

    expect(result.ok).toBe(false)

    if (result.ok) {
      return
    }

    expect(result.problems.join(" ")).toContain("APP_URL")
  })

  it("never includes the connection string or a full address in problems", () => {
    const result = parseAlertSettings({
      ...validSource,
      ALERT_RECIPIENTS: "ops@eldov.example,broken",
    })

    expect(result.ok).toBe(true)

    if (!result.ok) {
      return
    }

    const problems = result.settings.emailProblems.join(" ")

    expect(problems).not.toContain("super-secret-key")
    expect(problems).not.toContain("ops@eldov.example")
  })
})

describe("readAlertSchedule", () => {
  it("uses the default when the setting is missing", () => {
    expect(readAlertSchedule({})).toBe(defaultAlertSchedule)
  })

  it("returns a valid NCRONTAB expression", () => {
    expect(readAlertSchedule({ ALERT_SCHEDULE: "0 30 6 * * *" })).toBe(
      "0 30 6 * * *"
    )
  })

  it("falls back to the default when the expression is invalid", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})

    expect(readAlertSchedule({ ALERT_SCHEDULE: "every day" })).toBe(
      defaultAlertSchedule
    )
    expect(warn).toHaveBeenCalledOnce()
  })
})
