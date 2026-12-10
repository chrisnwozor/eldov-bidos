import { EmailClient, type EmailMessage } from "@azure/communication-email"

import type { EmailDeliverySettings } from "./settings"
import type { ExpirySummary } from "./summary"

/**
 * Thin wrapper around the Azure Communication Services email client. The job
 * depends on the small `EmailClientLike` interface, so tests can use a fake and
 * no test needs a real connection string.
 */

export type EmailPoller = {
  pollUntilDone: () => Promise<unknown>
}

export type EmailClientLike = {
  beginSend: (message: EmailMessage) => Promise<EmailPoller>
}

export function createEmailClient(connectionString: string): EmailClientLike {
  return new EmailClient(connectionString)
}

export function buildSummaryMessage(
  settings: EmailDeliverySettings,
  summary: ExpirySummary
): EmailMessage {
  return {
    senderAddress: settings.senderAddress,
    content: {
      subject: summary.subject,
      plainText: summary.plainText,
      html: summary.html,
    },
    recipients: {
      to: settings.recipients.map((address) => ({ address })),
    },
  }
}

export async function sendSummaryEmail(
  client: EmailClientLike,
  settings: EmailDeliverySettings,
  summary: ExpirySummary
): Promise<void> {
  const poller = await client.beginSend(buildSummaryMessage(settings, summary))

  await poller.pollUntilDone()
}
