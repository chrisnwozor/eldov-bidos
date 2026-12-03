// Daily alert job: emails one digest about compliance documents that are expiring
// or expired, bid deadlines that are coming up, guarantees about to lapse and
// contract milestones falling due. Each alert is recorded in
// notification_log so it's sent once per threshold, however often the job runs.
import { and, asc, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { alertThresholdFor, describeDaysLeft } from "@/lib/compliance";
import { APP_TIME_ZONE, dateKeyIn, daysBetween, formatDate, formatDateTime, todayIn } from "@/lib/dates";
import { escapeHtml, sendEmail } from "@/lib/email";
import { getSettings } from "@/lib/settings";

export interface AlertItem {
  kind: "document_expiry" | "deadline" | "guarantee_expiry" | "milestone";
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
  guaranteeAlerts: number;
  milestoneAlerts: number;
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
      companyName: schema.companies.name,
    })
    .from(schema.complianceDocuments)
    .innerJoin(schema.companies, eq(schema.companies.id, schema.complianceDocuments.companyId))
    .where(
      and(
        isNull(schema.complianceDocuments.archivedAt),
        isNull(schema.companies.archivedAt),
        isNotNull(schema.complianceDocuments.expiryDate),
      ),
    );

  for (const doc of documents) {
    if (!doc.expiryDate) continue;
    const daysLeft = daysBetween(today, doc.expiryDate);
    const threshold = alertThresholdFor(daysLeft, settings.expiryAlertDays);
    if (threshold === null) continue;
    items.push({
      kind: "document_expiry",
      subjectId: doc.id,
      title: doc.title,
      detail: `${doc.companyName} · ${doc.docType} — expiry ${formatDate(doc.expiryDate)} (${describeDaysLeft(daysLeft)})`,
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

  const guarantees = await db
    .select({
      id: schema.guarantees.id,
      kind: schema.guarantees.kind,
      issuer: schema.guarantees.issuer,
      expiryDate: schema.guarantees.expiryDate,
      job: schema.opportunities.title,
    })
    .from(schema.guarantees)
    .innerJoin(schema.opportunities, eq(schema.opportunities.id, schema.guarantees.opportunityId))
    .where(and(eq(schema.guarantees.status, "active"), isNotNull(schema.guarantees.expiryDate)));

  for (const g of guarantees) {
    if (!g.expiryDate) continue;
    const daysLeft = daysBetween(today, g.expiryDate);
    const threshold = alertThresholdFor(daysLeft, settings.expiryAlertDays);
    if (threshold === null) continue;
    const label = g.kind === "bid_security" ? "Bid security" : g.kind === "performance_bond" ? "Performance bond" : "Advance payment guarantee";
    items.push({
      kind: "guarantee_expiry",
      subjectId: g.id,
      title: `${label} — ${g.job}`,
      detail: `${g.issuer} — expiry ${formatDate(g.expiryDate)} (${describeDaysLeft(daysLeft)})`,
      thresholdDays: threshold,
      refDate: g.expiryDate,
      daysLeft,
    });
  }

  const milestones = await db
    .select({ id: schema.milestones.id, title: schema.milestones.title, dueDate: schema.milestones.dueDate, job: schema.opportunities.title })
    .from(schema.milestones)
    .innerJoin(schema.contracts, eq(schema.contracts.id, schema.milestones.contractId))
    .innerJoin(schema.opportunities, eq(schema.opportunities.id, schema.contracts.opportunityId))
    .where(and(eq(schema.milestones.done, false), eq(schema.contracts.status, "active"), isNotNull(schema.milestones.dueDate)));

  for (const m of milestones) {
    if (!m.dueDate) continue;
    const daysLeft = daysBetween(today, m.dueDate);
    const threshold = alertThresholdFor(daysLeft, settings.deadlineReminderDays);
    if (threshold === null) continue;
    items.push({
      kind: "milestone",
      subjectId: m.id,
      title: `${m.title} — ${m.job}`,
      detail: `due ${formatDate(m.dueDate)} (${describeDaysLeft(daysLeft)})`,
      thresholdDays: threshold,
      refDate: m.dueDate,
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
  const guarantees = items.filter((i) => i.kind === "guarantee_expiry").sort((a, b) => a.daysLeft - b.daysLeft);
  const milestones = items.filter((i) => i.kind === "milestone").sort((a, b) => a.daysLeft - b.daysLeft);
  const expired = docs.filter((d) => d.daysLeft < 0).length;

  const parts: string[] = [];
  if (expired > 0) parts.push(`${expired} expired`);
  if (docs.length - expired > 0) parts.push(`${docs.length - expired} expiring`);
  if (bids.length > 0) parts.push(`${bids.length} bid deadline${bids.length === 1 ? "" : "s"}`);
  if (guarantees.length > 0) parts.push(`${guarantees.length} guarantee${guarantees.length === 1 ? "" : "s"}`);
  if (milestones.length > 0) parts.push(`${milestones.length} milestone${milestones.length === 1 ? "" : "s"}`);
  const subject = `[${orgName} BidOS] ${parts.join(", ")}`;

  const section = (heading: string, list: AlertItem[]) =>
    list.length === 0 ? "" : `${heading}\n${list.map((i) => `- ${i.title}: ${i.detail}`).join("\n")}\n\n`;
  const text =
    `Daily alert from ${orgName} BidOS.\n\n` +
    section("Compliance documents", docs) +
    section("Bid deadlines", bids) +
    section("Bank guarantees", guarantees) +
    section("Contract milestones", milestones) +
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
    htmlSection("Bank guarantees", guarantees) +
    htmlSection("Contract milestones", milestones) +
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
    guaranteeAlerts: items.filter((i) => i.kind === "guarantee_expiry").length,
    milestoneAlerts: items.filter((i) => i.kind === "milestone").length,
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
