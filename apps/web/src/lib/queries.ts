import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { OpportunityStage } from "@/db/schema";
import { getDocumentStatus, type DocumentStatus } from "./compliance";
import { addDays, APP_TIME_ZONE, dateKeyIn, daysBetween, todayIn } from "./dates";
import { requirementState, STANDARD_REQUIREMENTS } from "./readiness";

export const OPEN_STAGES: OpportunityStage[] = ["identified", "preparing"];

export interface DocumentRow {
  id: string;
  companyId: string;
  companyName: string;
  title: string;
  docType: string;
  category: string;
  referenceNumber: string | null;
  issuingAuthority: string | null;
  issueDate: string | null;
  expiryDate: string | null;
  status: DocumentStatus;
  daysLeft: number | null;
  ownerName: string | null;
  hasFile: boolean;
}

const STATUS_ORDER: Record<DocumentStatus, number> = { expired: 0, expiring: 1, valid: 2, no_expiry: 3 };

export async function listDocuments(today: string = todayIn(), companyId?: string): Promise<DocumentRow[]> {
  const db = getDb();
  const docs = await db
    .select({
      id: schema.complianceDocuments.id,
      companyId: schema.complianceDocuments.companyId,
      companyName: schema.companies.name,
      title: schema.complianceDocuments.title,
      docType: schema.complianceDocuments.docType,
      category: schema.complianceDocuments.category,
      referenceNumber: schema.complianceDocuments.referenceNumber,
      issuingAuthority: schema.complianceDocuments.issuingAuthority,
      issueDate: schema.complianceDocuments.issueDate,
      expiryDate: schema.complianceDocuments.expiryDate,
      ownerName: schema.users.name,
    })
    .from(schema.complianceDocuments)
    .innerJoin(schema.companies, eq(schema.companies.id, schema.complianceDocuments.companyId))
    .leftJoin(schema.users, eq(schema.users.id, schema.complianceDocuments.ownerId))
    .where(
      and(
        isNull(schema.complianceDocuments.archivedAt),
        isNull(schema.companies.archivedAt),
        companyId ? eq(schema.complianceDocuments.companyId, companyId) : undefined,
      ),
    );

  const withFiles = docs.length
    ? await db
        .select({ documentId: schema.documentFiles.documentId })
        .from(schema.documentFiles)
        .where(and(eq(schema.documentFiles.isCurrent, true), inArray(schema.documentFiles.documentId, docs.map((d) => d.id))))
    : [];
  const fileSet = new Set(withFiles.map((f) => f.documentId));

  return docs
    .map((d) => ({ ...d, ...getDocumentStatus(d.expiryDate, today), hasFile: fileSet.has(d.id) }))
    .sort(
      (a, b) =>
        STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
        (a.daysLeft ?? Number.MAX_SAFE_INTEGER) - (b.daysLeft ?? Number.MAX_SAFE_INTEGER) ||
        a.title.localeCompare(b.title),
    );
}

export interface OpportunityRow {
  id: string;
  companyId: string;
  companyName: string;
  bidPriceKobo: bigint | null;
  title: string;
  buyer: string;
  referenceNumber: string | null;
  stage: OpportunityStage;
  submissionDeadline: Date | null;
  estimatedValueKobo: bigint | null;
  daysLeft: number | null;
  ownerName: string | null;
  requirementsTotal: number;
  requirementsReady: number;
  openTasks: number;
}

export async function listOpportunities(today: string = todayIn(), companyId?: string): Promise<OpportunityRow[]> {
  const db = getDb();
  const opps = await db
    .select({
      id: schema.opportunities.id,
      companyId: schema.opportunities.companyId,
      companyName: schema.companies.name,
      bidPriceKobo: schema.opportunities.bidPriceKobo,
      title: schema.opportunities.title,
      buyer: schema.opportunities.buyer,
      referenceNumber: schema.opportunities.referenceNumber,
      stage: schema.opportunities.stage,
      submissionDeadline: schema.opportunities.submissionDeadline,
      estimatedValueKobo: schema.opportunities.estimatedValueKobo,
      ownerName: schema.users.name,
    })
    .from(schema.opportunities)
    .innerJoin(schema.companies, eq(schema.companies.id, schema.opportunities.companyId))
    .leftJoin(schema.users, eq(schema.users.id, schema.opportunities.ownerId))
    .where(companyId ? eq(schema.opportunities.companyId, companyId) : undefined)
    .orderBy(asc(schema.opportunities.submissionDeadline), desc(schema.opportunities.createdAt));

  if (opps.length === 0) return [];
  const ids = opps.map((o) => o.id);

  const reqs = await db
    .select({
      opportunityId: schema.opportunityRequirements.opportunityId,
      expiryDate: schema.complianceDocuments.expiryDate,
      documentId: schema.opportunityRequirements.documentId,
      archivedAt: schema.complianceDocuments.archivedAt,
    })
    .from(schema.opportunityRequirements)
    .leftJoin(schema.complianceDocuments, eq(schema.complianceDocuments.id, schema.opportunityRequirements.documentId))
    .where(inArray(schema.opportunityRequirements.opportunityId, ids));

  const openTasks = await db
    .select({ opportunityId: schema.tasks.opportunityId })
    .from(schema.tasks)
    .where(and(inArray(schema.tasks.opportunityId, ids), eq(schema.tasks.done, false)));

  return opps.map((o) => {
    const mine = reqs.filter((r) => r.opportunityId === o.id);
    const ready = mine.filter(
      (r) =>
        requirementState(
          r.documentId ? { expiryDate: r.expiryDate, archived: r.archivedAt !== null } : null,
          today,
          o.submissionDeadline,
        ) === "ready",
    ).length;
    return {
      ...o,
      daysLeft: o.submissionDeadline ? daysBetween(today, dateKeyIn(o.submissionDeadline, APP_TIME_ZONE)) : null,
      requirementsTotal: mine.length,
      requirementsReady: ready,
      openTasks: openTasks.filter((t) => t.opportunityId === o.id).length,
    };
  });
}

export async function listActiveUsers() {
  return getDb()
    .select({ id: schema.users.id, name: schema.users.name })
    .from(schema.users)
    .where(eq(schema.users.isActive, true))
    .orderBy(asc(schema.users.name));
}

export async function recentActivity(limit = 10) {
  return getDb()
    .select({
      id: schema.auditEvents.id,
      summary: schema.auditEvents.summary,
      action: schema.auditEvents.action,
      entityType: schema.auditEvents.entityType,
      entityId: schema.auditEvents.entityId,
      createdAt: schema.auditEvents.createdAt,
      actorName: schema.users.name,
    })
    .from(schema.auditEvents)
    .leftJoin(schema.users, eq(schema.users.id, schema.auditEvents.actorId))
    .orderBy(desc(schema.auditEvents.createdAt))
    .limit(limit);
}

export async function listCompanies() {
  return getDb()
    .select({ id: schema.companies.id, name: schema.companies.name, rcNumber: schema.companies.rcNumber })
    .from(schema.companies)
    .where(isNull(schema.companies.archivedAt))
    .orderBy(asc(schema.companies.name));
}

export interface CompanyHealth {
  id: string;
  name: string;
  rcNumber: string | null;
  documents: number;
  expired: number;
  expiring: number;
  openBids: number;
  /** Standard eligibility document types this company has no in-date copy of. */
  missingStandard: string[];
}

/** Compliance summary per company, for the dashboard and the companies page. */
export async function companyHealth(today: string = todayIn()): Promise<CompanyHealth[]> {
  const [companies, docs, opps] = await Promise.all([listCompanies(), listDocuments(today), listOpportunities(today)]);
  return companies.map((c) => {
    const mine = docs.filter((d) => d.companyId === c.id);
    const inDate = new Set(mine.filter((d) => d.status !== "expired").map((d) => d.docType));
    return {
      ...c,
      documents: mine.length,
      expired: mine.filter((d) => d.status === "expired").length,
      expiring: mine.filter((d) => d.status === "expiring").length,
      openBids: opps.filter((o) => o.companyId === c.id && OPEN_STAGES.includes(o.stage)).length,
      missingStandard: STANDARD_REQUIREMENTS.map((r) => r.docType).filter((t) => !inDate.has(t)),
    };
  });
}

export interface AgendaItem {
  key: string;
  date: string;
  kind: "milestone" | "guarantee" | "opening" | "pre-bid" | "site-visit" | "clarification";
  title: string;
  detail: string;
  href: string;
}

/** Upcoming dated events across bids and contracts (next `days` days, plus overdue milestones). */
export async function agenda(today: string = todayIn(), days = 14): Promise<AgendaItem[]> {
  const db = getDb();
  const until = addDays(today, days);
  const [ms, gs, opps] = await Promise.all([
    db
      .select({ id: schema.milestones.id, title: schema.milestones.title, dueDate: schema.milestones.dueDate, contractId: schema.milestones.contractId, job: schema.opportunities.title })
      .from(schema.milestones)
      .innerJoin(schema.contracts, eq(schema.contracts.id, schema.milestones.contractId))
      .innerJoin(schema.opportunities, eq(schema.opportunities.id, schema.contracts.opportunityId))
      .where(and(eq(schema.milestones.done, false), eq(schema.contracts.status, "active"))),
    db
      .select({ id: schema.guarantees.id, kind: schema.guarantees.kind, issuer: schema.guarantees.issuer, expiryDate: schema.guarantees.expiryDate, opportunityId: schema.guarantees.opportunityId, job: schema.opportunities.title })
      .from(schema.guarantees)
      .innerJoin(schema.opportunities, eq(schema.opportunities.id, schema.guarantees.opportunityId))
      .where(eq(schema.guarantees.status, "active")),
    db
      .select({
        id: schema.opportunities.id,
        title: schema.opportunities.title,
        stage: schema.opportunities.stage,
        bidOpeningAt: schema.opportunities.bidOpeningAt,
        preBidMeetingAt: schema.opportunities.preBidMeetingAt,
        siteVisitAt: schema.opportunities.siteVisitAt,
        clarificationDeadline: schema.opportunities.clarificationDeadline,
      })
      .from(schema.opportunities)
      .where(inArray(schema.opportunities.stage, ["identified", "preparing", "submitted"])),
  ]);
  const items: AgendaItem[] = [];
  for (const m of ms) {
    if (m.dueDate && m.dueDate <= until) items.push({ key: `m-${m.id}`, date: m.dueDate, kind: "milestone", title: m.title, detail: m.job, href: `/contracts/${m.contractId}` });
  }
  for (const g of gs) {
    if (g.expiryDate && g.expiryDate <= addDays(today, 30)) {
      items.push({ key: `g-${g.id}`, date: g.expiryDate, kind: "guarantee", title: `${g.kind === "bid_security" ? "Bid security" : g.kind === "performance_bond" ? "Performance bond" : "Advance payment guarantee"} expires`, detail: `${g.issuer} · ${g.job}`, href: `/opportunities/${g.opportunityId}#guarantees` });
    }
  }
  for (const o of opps) {
    const push = (when: Date | null, kind: AgendaItem["kind"], label: string) => {
      if (!when) return;
      const d = dateKeyIn(when, APP_TIME_ZONE);
      if (d >= today && d <= until) items.push({ key: `${kind}-${o.id}`, date: d, kind, title: label, detail: o.title, href: `/opportunities/${o.id}` });
    };
    push(o.bidOpeningAt, "opening", "Bid opening");
    if (o.stage !== "submitted") {
      push(o.preBidMeetingAt, "pre-bid", "Pre-bid meeting");
      push(o.siteVisitAt, "site-visit", "Site visit");
      if (o.clarificationDeadline && o.clarificationDeadline >= today && o.clarificationDeadline <= until) {
        items.push({ key: `c-${o.id}`, date: o.clarificationDeadline, kind: "clarification", title: "Last day for clarifications", detail: o.title, href: `/opportunities/${o.id}` });
      }
    }
  }
  return items.sort((a, b) => a.date.localeCompare(b.date));
}

export async function moneySnapshot() {
  const db = getDb();
  const [contracts, invoices] = await Promise.all([
    db.select({ id: schema.contracts.id, status: schema.contracts.status }).from(schema.contracts),
    db.select({ amount: schema.invoices.amountKobo, status: schema.invoices.status }).from(schema.invoices),
  ]);
  return {
    activeContracts: contracts.filter((c) => c.status === "active").length,
    owed: invoices.filter((i) => i.status !== "paid").reduce((a, i) => a + i.amount, BigInt(0)),
  };
}
