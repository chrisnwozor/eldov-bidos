import { describe, expect, it, vi } from "vitest"
import type { EmailMessage } from "@azure/communication-email"

const { beginSend, pollUntilDone, MockEmailClient } = vi.hoisted(() => {
  const pollUntilDone = vi.fn(async () => ({ id: "message-1" }))
  const beginSend = vi.fn(async (message: EmailMessage) => ({
    message,
    pollUntilDone,
  }))
  const MockEmailClient = vi.fn(function EmailClientMock() {
    return { beginSend }
  })

  return { beginSend, pollUntilDone, MockEmailClient }
})

vi.mock("@azure/communication-email", () => ({
  EmailClient: MockEmailClient,
}))

import { buildExpirySummary } from "../summary"
import {
  buildSummaryMessage,
  createEmailClient,
  sendSummaryEmail,
} from "../email"
import type { EmailDeliverySettings } from "../settings"

const settings: EmailDeliverySettings = {
  connectionString:
    "endpoint=https://eldov.communication.azure.com/;accesskey=super-secret-key",
  senderAddress: "DoNotReply@eldov.example",
  recipients: ["ops@eldov.example", "lead@eldov.example"],
}

const summary = buildExpirySummary(
  [
    {
      id: "itf",
      documentName: "ITF Compliance Certificate",
      documentType: "ITF Compliance Certificate",
      expiryDate: "2026-12-05",
      fileName: "itf.pdf",
      reviewState: null,
    },
  ],
  { today: new Date("2026-12-10T09:00:00"), appUrl: "https://bidos.example.com" }
)

describe("createEmailClient", () => {
  it("creates the ACS client with the configured connection string", () => {
    const client = createEmailClient(settings.connectionString)

    expect(MockEmailClient).toHaveBeenCalledWith(settings.connectionString)
    expect(typeof client.beginSend).toBe("function")
  })
})

describe("buildSummaryMessage", () => {
  it("sets sender, recipients, subject, HTML and plain-text content", () => {
    const message = buildSummaryMessage(settings, summary)

    expect(message.senderAddress).toBe("DoNotReply@eldov.example")
    expect(message.recipients.to).toEqual([
      { address: "ops@eldov.example" },
      { address: "lead@eldov.example" },
    ])
    expect(message.content.subject).toBe(
      "Eldov BidOS: 1 expired, 0 expiring within 30 days"
    )
    expect(message.content.html).toContain("ITF Compliance Certificate")
    expect(message.content.plainText).toContain("ITF Compliance Certificate")
  })
})

describe("sendSummaryEmail", () => {
  it("sends one message and waits for the poller", async () => {
    const client = createEmailClient(settings.connectionString)

    await sendSummaryEmail(client, settings, summary)

    expect(beginSend).toHaveBeenCalledOnce()
    expect(pollUntilDone).toHaveBeenCalledOnce()

    const message = beginSend.mock.calls[0]?.[0]

    expect(message?.content.subject).toBe(summary.subject)
  })
})
