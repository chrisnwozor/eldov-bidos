import type { Metadata } from "next";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Card, CardHeader, Field, Input, PageHeader, Textarea } from "@/components/ui";
import { requireRole } from "@/lib/auth/dal";
import { alertRecipients } from "@/lib/jobs/alerts";
import { getSettings } from "@/lib/settings";
import { runAlertsNowAction, saveSettingsAction, sendTestEmailAction } from "./actions";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireRole(["admin"]);
  const settings = await getSettings();
  const recipients = await alertRecipients();
  const emailMode = process.env.EMAIL_DRIVER === "ses" ? "Amazon SES" : "console (development — emails are printed to the server log)";

  return (
    <>
      <PageHeader title="Settings" description="Organisation details and automatic alerts." />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Alerts" description="A daily email lists documents reaching these thresholds and upcoming bid deadlines. Each alert is sent once." />
          <ActionForm action={saveSettingsAction} className="space-y-4 p-4">
            <Field label="Organisation name" htmlFor="orgName">
              <Input id="orgName" name="orgName" defaultValue={settings.orgName} required maxLength={80} />
            </Field>
            <Field label="Alert recipients" htmlFor="alertEmails" hint="One email per line. Leave empty to send to all administrators.">
              <Textarea id="alertEmails" name="alertEmails" defaultValue={settings.alertEmails.join("\n")} rows={3} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Document expiry alerts (days before)" htmlFor="expiryAlertDays" hint="Also alerts on the expiry day and once after it expires.">
                <Input id="expiryAlertDays" name="expiryAlertDays" defaultValue={settings.expiryAlertDays.join(", ")} required />
              </Field>
              <Field label="Bid deadline reminders (days before)" htmlFor="deadlineReminderDays" hint="Also reminds on the deadline day.">
                <Input id="deadlineReminderDays" name="deadlineReminderDays" defaultValue={settings.deadlineReminderDays.join(", ")} required />
              </Field>
            </div>
            <SubmitButton>Save settings</SubmitButton>
          </ActionForm>
        </Card>

        <div className="min-w-0 space-y-6">
          <Card className="p-4">
            <p className="text-sm font-medium text-slate-900">Email delivery</p>
            <p className="mt-1 text-xs text-slate-500">Mode: {emailMode}</p>
            <p className="mt-1 text-xs text-slate-500">Currently sending to: {recipients.join(", ") || "nobody"}</p>
            <ActionForm action={sendTestEmailAction} className="mt-3">
              <SubmitButton variant="secondary" pendingText="Sending…">Send test email</SubmitButton>
            </ActionForm>
          </Card>
          <Card className="p-4">
            <p className="text-sm font-medium text-slate-900">Run the alert check now</p>
            <p className="mt-1 text-xs text-slate-500">In production this runs automatically every morning. Use this to test.</p>
            <ActionForm action={runAlertsNowAction} className="mt-3">
              <SubmitButton variant="secondary" pendingText="Checking…">Run now</SubmitButton>
            </ActionForm>
          </Card>
        </div>
      </div>
    </>
  );
}
