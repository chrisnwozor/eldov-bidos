import { describe, expect, it, vi, type Mock } from "vitest"

import type { ExpiryTrackedDocument } from "compliance-rules"

import {
  executeExpiryAlert,
  type AlertLogger,
  type ExpiryAlertDependencies,
} from "../job"

const today = new Date("2026-12-10T09:00:00")

const validSource: NodeJS.ProcessEnv = {
  DATABASE_URL: "postgresql://user:password@localhost:5432/eldov_bidos",
  ACS_CONNECTION_STRING:
    "endpoint=https://eldov.communication.azure.com/;accesskey=super-secret-key",
  ALERT_SENDER_ADDRESS: "DoNotReply@eldov.example",
  ALERT_RECIPIENTS: "ops@eldov.example,lead@eldov.example",
  APP_URL: "https://bidos.example.com",
}

const expiringDocuments: ExpiryTrackedDocument[] = [
  {
    id: "tax",
    documentName: "Tax Clearance Certificate",
    documentType: "Tax Clearance Certificate",
    expiryDate: "2026-12-05",
    fileName: "tax.pdf",
    reviewState: null,
  },
  {
    id: "itf",
    documentName: "ITF Compliance Certificate",
    documentType: "ITF Compliance Certificate",
    expiryDate: "2026-12-17",
    fileName: "itf.pdf",
    reviewState: null,
  },
]

type LogMock = {
  info: Mock
  error: Mock
}

function createLog(): AlertLogger & LogMock {
  return {
    info: vi.fn(),
    error: vi.fn(),
  }
}

function createDependencies(
  overrides: Partial<ExpiryAlertDependencies> = {}
): ExpiryAlertDependencies {
  return {
    source: validSource,
    now: today,
    log: createLog(),
    readDocuments: async () => expiringDocuments,
    sendEmail: async () => {},
    ...overrides,
  }
}

describe("executeExpiryAlert", () => {
  it("sends one summary email and returns counts only", async () => {
    const sendEmail = vi.fn(async () => {})
    const result = await executeExpiryAlert(createDependencies({ sendEmail }))

    expect(result.status).toBe("sent")
    expect(result.emailSent).toBe(true)
    expect(result.counts).toEqual({
      expired: 1,
      within7: 1,
      within14: 0,
      within30: 0,
      total: 2,
    })
    expect(sendEmail).toHaveBeenCalledOnce()
    expect(Object.keys(result)).toEqual(["status", "emailSent", "counts"])
  })

  it("builds a subject with the expired and 30-day counts", async () => {
    const sendEmail = vi.fn(async () => {})
    await executeExpiryAlert(createDependencies({ sendEmail }))

    const [settings, summary] = sendEmail.mock.calls[0] as unknown as [
      { recipients: string[]; senderAddress: string },
      { subject: string; html: string; plainText: string },
    ]

    expect(settings.senderAddress).toBe("DoNotReply@eldov.example")
    expect(settings.recipients).toHaveLength(2)
    expect(summary.subject).toBe(
      "Eldov BidOS: 1 expired, 1 expiring within 30 days"
    )
    expect(summary.html).toContain("Tax Clearance Certificate")
    expect(summary.plainText).toContain("Tax Clearance Certificate")
  })

  it("does not send an email when nothing is expiring", async () => {
    const sendEmail = vi.fn(async () => {})
    const log = createLog()
    const result = await executeExpiryAlert(
      createDependencies({
        readDocuments: async () => [],
        sendEmail,
        log,
      })
    )

    expect(result.status).toBe("skipped-empty")
    expect(result.emailSent).toBe(false)
    expect(result.counts.total).toBe(0)
    expect(sendEmail).not.toHaveBeenCalled()
    expect(log.info).toHaveBeenCalledOnce()
  })

  it("sends an empty summary when ALERT_SEND_WHEN_EMPTY=true", async () => {
    const sendEmail = vi.fn(async () => {})
    const result = await executeExpiryAlert(
      createDependencies({
        source: { ...validSource, ALERT_SEND_WHEN_EMPTY: "true" },
        readDocuments: async () => [],
        sendEmail,
      })
    )

    expect(result.status).toBe("sent")
    expect(result.emailSent).toBe(true)
    expect(sendEmail).toHaveBeenCalledOnce()
  })

  it("fails closed when ALERT_RECIPIENTS is missing", async () => {
    const sendEmail = vi.fn(async () => {})
    const readDocuments = vi.fn(async () => expiringDocuments)
    const log = createLog()
    const result = await executeExpiryAlert(
      createDependencies({
        source: { ...validSource, ALERT_RECIPIENTS: undefined },
        readDocuments,
        sendEmail,
        log,
      })
    )

    expect(result.status).toBe("skipped-not-configured")
    expect(result.emailSent).toBe(false)
    expect(sendEmail).not.toHaveBeenCalled()
    expect(readDocuments).not.toHaveBeenCalled()
    expect(log.error).toHaveBeenCalledOnce()

    const logged = String(log.error.mock.calls[0]?.[0])

    expect(logged).toContain("ALERT_RECIPIENTS")
    expect(logged).not.toContain("super-secret-key")
    expect(logged).not.toContain("ops@eldov.example")
  })

  it("fails closed when the ACS settings are missing", async () => {
    const sendEmail = vi.fn(async () => {})
    const log = createLog()
    const result = await executeExpiryAlert(
      createDependencies({
        source: {
          ...validSource,
          ACS_CONNECTION_STRING: undefined,
          ALERT_SENDER_ADDRESS: undefined,
        },
        sendEmail,
        log,
      })
    )

    expect(result.status).toBe("skipped-not-configured")
    expect(sendEmail).not.toHaveBeenCalled()

    const logged = String(log.error.mock.calls[0]?.[0])

    expect(logged).toContain("ACS_CONNECTION_STRING")
    expect(logged).toContain("ALERT_SENDER_ADDRESS")
  })

  it("does not read the database when the settings are invalid", async () => {
    const readDocuments = vi.fn(async () => expiringDocuments)
    const sendEmail = vi.fn(async () => {})
    const log = createLog()
    const result = await executeExpiryAlert(
      createDependencies({
        source: { ...validSource, DATABASE_URL: undefined },
        readDocuments,
        sendEmail,
        log,
      })
    )

    expect(result.status).toBe("skipped-not-configured")
    expect(result.emailSent).toBe(false)
    expect(readDocuments).not.toHaveBeenCalled()
    expect(sendEmail).not.toHaveBeenCalled()
    expect(log.error).toHaveBeenCalledOnce()
  })

  it("reports a failed send without throwing", async () => {
    const log = createLog()
    const result = await executeExpiryAlert(
      createDependencies({
        sendEmail: async () => {
          throw new Error("ACS rejected the message")
        },
        log,
      })
    )

    expect(result.status).toBe("failed")
    expect(result.emailSent).toBe(false)
    expect(log.error).toHaveBeenCalledOnce()
    expect(String(log.error.mock.calls[0]?.[0])).not.toContain(
      "ACS rejected the message"
    )
  })

  it("reports a failed read without sending an email", async () => {
    const sendEmail = vi.fn(async () => {})
    const log = createLog()
    const result = await executeExpiryAlert(
      createDependencies({
        readDocuments: async () => {
          throw new Error("connection refused")
        },
        sendEmail,
        log,
      })
    )

    expect(result.status).toBe("failed")
    expect(result.emailSent).toBe(false)
    expect(sendEmail).not.toHaveBeenCalled()
    expect(log.error).toHaveBeenCalledOnce()
  })
})
