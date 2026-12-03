"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { type ActionState, toActionError } from "@/lib/action-state";
import { assertAdmin } from "@/lib/auth/dal";
import { sendEmail } from "@/lib/email";
import { alertRecipients, runAlertJob } from "@/lib/jobs/alerts";
import { getSettings, recordAudit } from "@/lib/settings";

function parseDays(raw: string, label: string): number[] {
  const parts = raw.split(",").map((p) => p.trim()).filter(Boolean);
  const days = parts.map((p) => Number(p));
  if (parts.length === 0 || days.some((d) => !Number.isInteger(d) || d < 1 || d > 365)) {
    throw new z.ZodError([{ code: "custom", path: [label], message: `${label}: use whole numbers from 1 to 365, separated by commas.`, input: raw }]);
  }
  return [...new Set(days)].sort((a, b) => b - a);
}

export async function saveSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const admin = await assertAdmin();
    await getSettings(); // make sure the row exists
    const orgName = z.string().trim().min(2, "Enter the organisation name.").max(80).parse(formData.get("orgName"));
    const emails = String(formData.get("alertEmails") ?? "")
      .split(/[\s,;]+/)
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
    const alertEmails = z.array(z.email("One of the alert emails isn't valid.")).max(20).parse([...new Set(emails)]);
    const expiryAlertDays = parseDays(String(formData.get("expiryAlertDays") ?? ""), "Expiry alerts");
    const deadlineReminderDays = parseDays(String(formData.get("deadlineReminderDays") ?? ""), "Deadline reminders");

    await getDb()
      .update(schema.settings)
      .set({ orgName, alertEmails, expiryAlertDays, deadlineReminderDays, updatedAt: new Date() })
      .where(eq(schema.settings.id, 1));
    await recordAudit({ actorId: admin.id, action: "settings_updated", entityType: "settings", summary: `${admin.name} updated alert settings` });
    revalidatePath("/", "layout");
    return { ok: "Settings saved." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function sendTestEmailAction(): Promise<ActionState> {
  try {
    await assertAdmin();
    const to = await alertRecipients();
    if (to.length === 0) return { error: "There are no alert recipients." };
    const settings = await getSettings();
    await sendEmail({
      to,
      subject: `[${settings.orgName} BidOS] Test email`,
      text: "This is a test from BidOS. If you received it, expiry alerts will reach you.",
      html: "<p>This is a test from BidOS. If you received it, expiry alerts will reach you.</p>",
    });
    return { ok: `Test email sent to ${to.join(", ")}.` };
  } catch (error) {
    return toActionError(error);
  }
}

export async function runAlertsNowAction(): Promise<ActionState> {
  try {
    const admin = await assertAdmin();
    const result = await runAlertJob();
    await recordAudit({
      actorId: admin.id,
      action: "alerts_run",
      entityType: "settings",
      summary: `${admin.name} ran the alert check (${result.documentAlerts} document, ${result.deadlineAlerts} deadline, ${result.guaranteeAlerts} guarantee, ${result.milestoneAlerts} milestone alerts)`,
    });
    if (!result.emailSent) {
      return { ok: "Checked. Nothing new to alert about — each alert is only sent once per threshold." };
    }
    return { ok: `Sent ${result.documentAlerts} document, ${result.deadlineAlerts} deadline, ${result.guaranteeAlerts} guarantee and ${result.milestoneAlerts} milestone alert(s) to ${result.recipients.join(", ")}.` };
  } catch (error) {
    return toActionError(error);
  }
}
