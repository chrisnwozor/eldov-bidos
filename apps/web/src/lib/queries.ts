import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { OpportunityStage } from "@/db/schema";
import { getDocumentStatus, type DocumentStatus } from "./compliance";
import { APP_TIME_ZONE, dateKeyIn, daysBetween, todayIn } from "./dates";
import { requirementState } from "./readiness";

export const OPEN_STAGES: OpportunityStage[] = ["identified", "preparing"];

export interface DocumentRow {
  id: string;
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

export async function listDocuments(today: string = todayIn()): Promise<DocumentRow[]> {
  const db = getDb();
  const docs = await db
    .select({
      id: schema.complianceDocuments.id,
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
    .leftJoin(schema.users, eq(schema.users.id, schema.complianceDocuments.ownerId))
    .where(isNull(schema.complianceDocuments.archivedAt));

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

export async function listOpportunities(today: string = todayIn()): Promise<OpportunityRow[]> {
  const db = getDb();
  const opps = await db
    .select({
      id: schema.opportunities.id,
      title: schema.opportunities.title,
      buyer: schema.opportunities.buyer,
      referenceNumber: schema.opportunities.referenceNumber,
      stage: schema.opportunities.stage,
      submissionDeadline: schema.opportunities.submissionDeadline,
      estimatedValueKobo: schema.opportunities.estimatedValueKobo,
      ownerName: schema.users.name,
    })
    .from(schema.opportunities)
    .leftJoin(schema.users, eq(schema.users.id, schema.opportunities.ownerId))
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
