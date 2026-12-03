// Daily alert job: emails one digest about compliance documents that are expiring
// or expired, and bid deadlines that are coming up. Each alert is recorded in
// notification_log so it's sent once per threshold, however often the job runs.
import { and, asc, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { alertThresholdFor, describeDaysLeft } from "@/lib/compliance";
import { APP_TIME_ZONE, dateKeyIn, daysBetween, formatDate, formatDateTime, todayIn } from "@/lib/dates";
import { escapeHtml, sendEmail } from "@/lib/email";
import { getSettings } from "@/lib/settings";

export interface AlertItem {
  kind: "document_expiry" | "deadline";
  subjectId: string;
  title: string;
  detail: string;
  thresholdDays: number;
  refDate: string;
  daysLeft: number;
}

export interface AlertRunResult {
  today: string;
  recipients: string[];
  documentAlerts: number;
  deadlineAlerts: number;
  emailSent: boolean;
  dryRun: boolean;
}

export async function findDueAlerts(today: string = todayIn()): Promise<AlertItem[]> {
  const db = getDb();
  const settings = await getSettings();
  const items: AlertItem[] = [];

  const documents = await db
    .select({
      id: schema.complianceDocuments.id,
      title: schema.complianceDocuments.title,
      docType: schema.complianceDocuments.docType,
      expiryDate: schema.complianceDocuments.expiryDate,
    })
    .from(schema.complianceDocuments)
    .where(and(isNull(schema.complianceDocuments.archivedAt), isNotNull(schema.complianceDocuments.expiryDate)));

  for (const doc of documents) {
    if (!doc.expiryDate) continue;
    const daysLeft = daysBetween(today, doc.expiryDate);
    const threshold = alertThresholdFor(daysLeft, settings.expiryAlertDays);
    if (threshold === null) continue;
    items.push({
      kind: "document_expiry",
      subjectId: doc.id,
      title: doc.title,
      detail: `${doc.docType} — expiry ${formatDate(doc.expiryDate)} (${describeDaysLeft(daysLeft)})`,
      thresholdDays: threshold,
      refDate: doc.expiryDate,
      daysLeft,
    });
  }

  const openBids = await db
    .select({
      id: schema.opportunities.id,
      title: schema.opportunities.title,
      buyer: schema.opportunities.buyer,
      deadline: schema.opportunities.submissionDeadline,
    })
    .from(schema.opportunities)
    .where(
      and(
        inArray(schema.opportunities.stage, ["identified", "preparing"]),
        isNotNull(schema.opportunities.submissionDeadline),
      ),
    )
    .orderBy(asc(schema.opportunities.submissionDeadline));

  for (const bid of openBids) {
    if (!bid.deadline) continue;
    const deadlineDay = dateKeyIn(bid.deadline, APP_TIME_ZONE);
    const daysLeft = daysBetween(today, deadlineDay);
    if (daysLeft < 0) continue; // already passed; it shows on the dashboard instead
    const threshold = alertThresholdFor(daysLeft, settings.deadlineReminderDays);
    if (threshold === null) continue;
    items.push({
      kind: "deadline",
      subjectId: bid.id,
      title: bid.title,
      detail: `${bid.buyer} — closes ${formatDateTime(bid.deadline)} (${daysLeft === 0 ? "today" : `in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`})`,
      thresholdDays: threshold,
      refDate: deadlineDay,
      daysLeft,
    });
  }

  if (items.length === 0) return items;

  // Drop anything already alerted at this threshold.
  const sent = await db
    .select({
      kind: schema.notificationLog.kind,
      subjectId: schema.notificationLog.subjectId,
      thresholdDays: schema.notificationLog.thresholdDays,
      refDate: schema.notificationLog.refDate,
    })
    .from(schema.notificationLog)
    .where(inArray(schema.notificationLog.subjectId, items.map((i) => i.subjectId)));
  const sentKeys = new Set(sent.map((s) => `${s.kind}|${s.subjectId}|${s.thresholdDays}|${s.refDate}`));
  return items.filter((i) => !sentKeys.has(`${i.kind}|${i.subjectId}|${i.thresholdDays}|${i.refDate}`));
}

export async function alertRecipients(): Promise<string[]> {
  const settings = await getSettings();
  if (settings.alertEmails.length > 0) return settings.alertEmails;
  const admins = await getDb()
    .select({ email: schema.users.email })
    .from(schema.users)
    .where(and(eq(schema.users.role, "admin"), eq(schema.users.isActive, true)));
  return admins.map((a) => a.email);
}

export function buildDigest(orgName: string, items: AlertItem[], appUrl: string | undefined) {
  const docs = items.filter((i) => i.kind === "document_expiry").sort((a, b) => a.daysLeft - b.daysLeft);
  const bids = items.filter((i) => i.kind === "deadline").sort((a, b) => a.daysLeft - b.daysLeft);
  const expired = docs.filter((d) => d.daysLeft < 0).length;

  const parts: string[] = [];
  if (expired > 0) parts.push(`${expired} expired`);
  if (docs.length - expired > 0) parts.push(`${docs.length - expired} expiring`);
  if (bids.length > 0) parts.push(`${bids.length} bid deadline${bids.length === 1 ? "" : "s"}`);
  const subject = `[${orgName} BidOS] ${parts.join(", ")}`;

  const section = (heading: string, list: AlertItem[]) =>
    list.length === 0 ? "" : `${heading}\n${list.map((i) => `- ${i.title}: ${i.detail}`).join("\n")}\n\n`;
  const text =
    `Daily alert from ${orgName} BidOS.\n\n` +
    section("Compliance documents", docs) +
    section("Bid deadlines", bids) +
    (appUrl ? `Open BidOS: ${appUrl}\n` : "");

  const htmlSection = (heading: string, list: AlertItem[]) =>
    list.length === 0
      ? ""
      : `<h3 style="margin:16px 0 8px">${escapeHtml(heading)}</h3><ul>${list
          .map((i) => `<li><strong>${escapeHtml(i.title)}</strong>: ${escapeHtml(i.detail)}</li>`)
          .join("")}</ul>`;
  const html =
    `<div style="font-family:Arial,sans-serif;font-size:14px;color:#0f172a">` +
    `<p>Daily alert from <strong>${escapeHtml(orgName)} BidOS</strong>.</p>` +
    htmlSection("Compliance documents", docs) +
    htmlSection("Bid deadlines", bids) +
    (appUrl ? `<p><a href="${escapeHtml(appUrl)}">Open BidOS</a></p>` : "") +
    `</div>`;

  return { subject, text, html };
}

export async function runAlertJob(options: { dryRun?: boolean; today?: string } = {}): Promise<AlertRunResult> {
  const today = options.today ?? todayIn();
  const dryRun = options.dryRun ?? false;
  const items = await findDueAlerts(today);
  const recipients = await alertRecipients();
  const result: AlertRunResult = {
    today,
    recipients,
    documentAlerts: items.filter((i) => i.kind === "document_expiry").length,
    deadlineAlerts: items.filter((i) => i.kind === "deadline").length,
    emailSent: false,
    dryRun,
  };
  if (items.length === 0 || recipients.length === 0 || dryRun) return result;

  const settings = await getSettings();
  const digest = buildDigest(settings.orgName, items, process.env.APP_URL);
  // Send first, then record. If sending fails nothing is recorded and the next run retries.
  await sendEmail({ to: recipients, ...digest });
  await getDb()
    .insert(schema.notificationLog)
    .values(
      items.map((i) => ({
        kind: i.kind,
        subjectId: i.subjectId,
        thresholdDays: i.thresholdDays,
        refDate: i.refDate,
        recipients: recipients.join(", "),
      })),
    )
    .onConflictDoNothing();
  result.emailSent = true;
  return result;
}
