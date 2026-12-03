// Outgoing email. EMAIL_DRIVER=console (default: prints to the server log)
// or EMAIL_DRIVER=ses (Amazon SES, sender must be a verified identity).
import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";

export interface EmailMessage {
  to: string[];
  subject: string;
  text: string;
  html: string;
}

let ses: SESv2Client | undefined;

export async function sendEmail(message: EmailMessage): Promise<void> {
  if (message.to.length === 0) return;

  if (process.env.EMAIL_DRIVER === "ses") {
    const from = process.env.EMAIL_FROM;
    if (!from) throw new Error("EMAIL_FROM is not set");
    ses ??= new SESv2Client({ region: process.env.AWS_REGION });
    await ses.send(
      new SendEmailCommand({
        FromEmailAddress: from,
        Destination: { ToAddresses: message.to },
        Content: {
          Simple: {
            Subject: { Data: message.subject, Charset: "UTF-8" },
            Body: {
              Text: { Data: message.text, Charset: "UTF-8" },
              Html: { Data: message.html, Charset: "UTF-8" },
            },
          },
        },
      }),
    );
    return;
  }

  console.info(
    `[email:console] To: ${message.to.join(", ")}\nSubject: ${message.subject}\n\n${message.text}\n`,
  );
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
