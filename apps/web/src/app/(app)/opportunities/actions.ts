"use server";

import { and, desc, eq, isNull, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { guaranteeKind, guaranteeStatus, opportunityStage } from "@/db/schema";
import { type ActionState, toActionError, UserFacingError } from "@/lib/action-state";
import { assertAdmin, assertCanEdit } from "@/lib/auth/dal";
import { todayIn } from "@/lib/dates";
import {
  fields,
  optionalDate,
  optionalDateTime,
  optionalMoney,
  optionalPositiveInt,
  optionalText,
  optionalUuid,
  requiredMoney,
  requiredText,
} from "@/lib/forms";
import { CATEGORIES, METHODS } from "@/lib/procurement";
import { STANDARD_REQUIREMENTS } from "@/lib/readiness";
import { recordAudit } from "@/lib/settings";

const opportunitySchema = z.object({
  companyId: z.uuid("Choose the company bidding."),
  title: z.string().trim().min(3, "Enter the tender title.").max(250),
  buyer: z.string().trim().min(2, "Enter the procuring entity.").max(200),
  referenceNumber: optionalText(120),
  location: optionalText(120),
  category: z
    .string()
    .transform((v) => (v === "" ? null : v))
    .pipe(z.enum(CATEGORIES).nullable()),
  procurementMethod: z
    .string()
    .transform((v) => (v === "" ? null : v))
    .pipe(z.enum(METHODS).nullable()),
  sourceOfAdvert: optionalText(200),
  submissionDeadline: optionalDateTime,
  bidOpeningAt: optionalDateTime,
  preBidMeetingAt: optionalDateTime,
  siteVisitAt: optionalDateTime,
  clarificationDeadline: optionalDate,
  bidValidityDays: optionalPositiveInt("Bid validity", 365),
  estimatedValue: optionalMoney,
  bidPrice: optionalMoney,
  tenderFee: optionalMoney,
  ownerId: optionalUuid,
  notes: optionalText(4000),
});

const FIELDS = [
  "companyId", "title", "buyer", "referenceNumber", "location", "category", "procurementMethod", "sourceOfAdvert",
  "submissionDeadline", "bidOpeningAt", "preBidMeetingAt", "siteVisitAt", "clarificationDeadline", "bidValidityDays",
  "estimatedValue", "bidPrice", "tenderFee", "ownerId", "notes",
] as const;

function readOpportunity(formData: FormData) {
  const { estimatedValue, bidPrice, tenderFee, ...rest } = opportunitySchema.parse(fields(formData, FIELDS));
  return { ...rest, estimatedValueKobo: estimatedValue, bidPriceKobo: bidPrice, tenderFeeKobo: tenderFee };
}

async function assertCompany(companyId: string) {
  const [company] = await getDb()
    .select({ id: schema.companies.id })
    .from(schema.companies)
    .where(and(eq(schema.companies.id, companyId), isNull(schema.companies.archivedAt)))
    .limit(1);
  if (!company) throw new UserFacingError("Choose the company bidding.");
}

async function opportunityTitle(id: string): Promise<string> {
  const [opp] = await getDb().select({ title: schema.opportunities.title }).from(schema.opportunities).where(eq(schema.opportunities.id, id)).limit(1);
  if (!opp) throw new UserFacingError("Bid not found.");
  return opp.title;
}

function refresh(id?: string) {
  revalidatePath("/", "layout");
  if (id) revalidatePath(`/opportunities/${id}`);
}

export async function createOpportunityAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let newId: string;
  try {
    const user = await assertCanEdit();
    const input = readOpportunity(formData);
    await assertCompany(input.companyId);
    const [opp] = await getDb()
      .insert(schema.opportunities)
      .values({ ...input, ownerId: input.ownerId ?? user.id, createdById: user.id })
      .returning({ id: schema.opportunities.id, title: schema.opportunities.title });
    newId = opp.id;
    if (formData.get("addStandard") === "on") await addStandardRequirements(opp.id);
    await recordAudit({ actorId: user.id, action: "opportunity_created", entityType: "opportunity", entityId: opp.id, summary: `${user.name} added bid "${opp.title}"` });
  } catch (error) {
    return toActionError(error);
  }
  refresh();
  redirect(`/opportunities/${newId}?saved=1`);
}

export async function updateOpportunityAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const user = await assertCanEdit();
    const id = z.uuid().parse(formData.get("id"));
    const input = readOpportunity(formData);
    await assertCompany(input.companyId);
    const db = getDb();
    const [opp] = await db
      .update(schema.opportunities)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(schema.opportunities.id, id))
      .returning({ title: schema.opportunities.title });
    if (!opp) throw new UserFacingError("Bid not found.");
    // If the bidding company changed, unlink documents that belong to another company.
    await db.execute(sql`
      update opportunity_requirements r set document_id = null
      from compliance_documents d
      where r.document_id = d.id and r.opportunity_id = ${id} and d.company_id <> ${input.companyId}`);
    await recordAudit({ actorId: user.id, action: "opportunity_updated", entityType: "opportunity", entityId: id, summary: `${user.name} updated bid "${opp.title}"` });
    refresh(id);
    return { ok: "Changes saved." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function changeStageAction(formData: FormData): Promise<void> {
  const user = await assertCanEdit();
  const id = z.uuid().parse(formData.get("id"));
  const stage = z.enum(opportunityStage.enumValues).parse(formData.get("stage"));
  const [opp] = await getDb()
    .update(schema.opportunities)
    .set({ stage, updatedAt: new Date() })
    .where(eq(schema.opportunities.id, id))
    .returning({ title: schema.opportunities.title });
  if (opp) {
    await recordAudit({ actorId: user.id, action: "opportunity_stage", entityType: "opportunity", entityId: id, summary: `${user.name} moved "${opp.title}" to ${stage}` });
  }
  refresh(id);
}

/** Adds the usual eligibility documents and links each to the bidding company's vault. */
async function addStandardRequirements(opportunityId: string) {
  const db = getDb();
  const [opp] = await db
    .select({ companyId: schema.opportunities.companyId })
    .from(schema.opportunities)
    .where(eq(schema.opportunities.id, opportunityId))
    .limit(1);
  if (!opp) return;
  const docs = await db
    .select({ id: schema.complianceDocuments.id, docType: schema.complianceDocuments.docType })
    .from(schema.complianceDocuments)
    .where(and(isNull(schema.complianceDocuments.archivedAt), eq(schema.complianceDocuments.companyId, opp.companyId)))
    // Latest-expiring first; documents without expiry sort first too.
    .orderBy(sql`${schema.complianceDocuments.expiryDate} desc nulls first`);
  const existing = await db
    .select({ label: schema.opportunityRequirements.label })
    .from(schema.opportunityRequirements)
    .where(eq(schema.opportunityRequirements.opportunityId, opportunityId));
  const have = new Set(existing.map((e) => e.label));
  const rows = STANDARD_REQUIREMENTS.filter((r) => !have.has(r.label)).map((r) => ({
    opportunityId,
    label: r.label,
    documentId: docs.find((d) => d.docType === r.docType)?.id ?? null,
  }));
  if (rows.length > 0) await db.insert(schema.opportunityRequirements).values(rows);
}

export async function addStandardRequirementsAction(formData: FormData): Promise<void> {
  await assertCanEdit();
  const id = z.uuid().parse(formData.get("id"));
  await addStandardRequirements(id);
  refresh(id);
}

/** Only allow linking documents that belong to the bid's company. */
async function assertDocumentForOpportunity(opportunityId: string, documentId: string | null) {
  if (!documentId) return;
  const [row] = await getDb()
    .select({ id: schema.complianceDocuments.id })
    .from(schema.complianceDocuments)
    .innerJoin(schema.opportunities, eq(schema.opportunities.companyId, schema.complianceDocuments.companyId))
    .where(and(eq(schema.complianceDocuments.id, documentId), eq(schema.opportunities.id, opportunityId)))
    .limit(1);
  if (!row) throw new UserFacingError("That document belongs to a different company.");
}

export async function addRequirementAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await assertCanEdit();
    const opportunityId = z.uuid().parse(formData.get("opportunityId"));
    const label = requiredText("the requirement", 250).parse(formData.get("label"));
    const documentId = optionalUuid.parse(String(formData.get("documentId") ?? ""));
    await assertDocumentForOpportunity(opportunityId, documentId);
    await getDb().insert(schema.opportunityRequirements).values({ opportunityId, label, documentId });
    refresh(opportunityId);
    return { ok: "Requirement added." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function linkRequirementAction(formData: FormData): Promise<void> {
  await assertCanEdit();
  const id = z.uuid().parse(formData.get("id"));
  const documentId = optionalUuid.parse(String(formData.get("documentId") ?? ""));
  const db = getDb();
  const [req] = await db
    .select({ opportunityId: schema.opportunityRequirements.opportunityId })
    .from(schema.opportunityRequirements)
    .where(eq(schema.opportunityRequirements.id, id))
    .limit(1);
  if (!req) return;
  await assertDocumentForOpportunity(req.opportunityId, documentId);
  await db.update(schema.opportunityRequirements).set({ documentId }).where(eq(schema.opportunityRequirements.id, id));
  refresh(req.opportunityId);
}

export async function removeRequirementAction(formData: FormData): Promise<void> {
  await assertCanEdit();
  const id = z.uuid().parse(formData.get("id"));
  const [req] = await getDb()
    .delete(schema.opportunityRequirements)
    .where(eq(schema.opportunityRequirements.id, id))
    .returning({ opportunityId: schema.opportunityRequirements.opportunityId });
  refresh(req?.opportunityId);
}

export async function addTaskAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await assertCanEdit();
    const opportunityId = z.uuid().parse(formData.get("opportunityId"));
    const title = requiredText("the task", 250).parse(formData.get("title"));
    const assigneeId = optionalUuid.parse(String(formData.get("assigneeId") ?? ""));
    const dueDate = optionalDate.parse(String(formData.get("dueDate") ?? ""));
    await getDb().insert(schema.tasks).values({ opportunityId, title, assigneeId, dueDate });
    refresh(opportunityId);
    return { ok: "Task added." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function toggleTaskAction(formData: FormData): Promise<void> {
  await assertCanEdit();
  const id = z.uuid().parse(formData.get("id"));
  const done = formData.get("done") === "true";
  const [task] = await getDb()
    .update(schema.tasks)
    .set({ done })
    .where(eq(schema.tasks.id, id))
    .returning({ opportunityId: schema.tasks.opportunityId });
  refresh(task?.opportunityId);
}

export async function deleteTaskAction(formData: FormData): Promise<void> {
  await assertCanEdit();
  const id = z.uuid().parse(formData.get("id"));
  const [task] = await getDb()
    .delete(schema.tasks)
    .where(eq(schema.tasks.id, id))
    .returning({ opportunityId: schema.tasks.opportunityId });
  refresh(task?.opportunityId);
}

// ---- Costs -------------------------------------------------------------

export async function addExpenseAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await assertCanEdit();
    const opportunityId = z.uuid().parse(formData.get("opportunityId"));
    const description = requiredText("what the money was for", 200).parse(formData.get("description"));
    const amountKobo = requiredMoney("the amount").parse(String(formData.get("amount") ?? ""));
    const spentOn = optionalDate.parse(String(formData.get("spentOn") ?? ""));
    await getDb().insert(schema.bidExpenses).values({ opportunityId, description, amountKobo, spentOn });
    refresh(opportunityId);
    return { ok: "Expense added." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function removeExpenseAction(formData: FormData): Promise<void> {
  await assertCanEdit();
  const id = z.uuid().parse(formData.get("id"));
  const [row] = await getDb()
    .delete(schema.bidExpenses)
    .where(eq(schema.bidExpenses.id, id))
    .returning({ opportunityId: schema.bidExpenses.opportunityId });
  refresh(row?.opportunityId);
}

export async function addQuoteAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await assertCanEdit();
    const opportunityId = z.uuid().parse(formData.get("opportunityId"));
    const supplierId = z.uuid("Choose a supplier.").parse(formData.get("supplierId"));
    const amountKobo = requiredMoney("the quoted amount").parse(String(formData.get("amount") ?? ""));
    const description = optionalText(300).parse(String(formData.get("description") ?? ""));
    const validUntil = optionalDate.parse(String(formData.get("validUntil") ?? ""));
    await getDb().insert(schema.quotes).values({ opportunityId, supplierId, amountKobo, description, validUntil });
    refresh(opportunityId);
    return { ok: "Quote added." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function toggleQuoteAction(formData: FormData): Promise<void> {
  await assertCanEdit();
  const id = z.uuid().parse(formData.get("id"));
  const selected = formData.get("selected") === "true";
  const [row] = await getDb()
    .update(schema.quotes)
    .set({ selected })
    .where(eq(schema.quotes.id, id))
    .returning({ opportunityId: schema.quotes.opportunityId });
  refresh(row?.opportunityId);
}

export async function removeQuoteAction(formData: FormData): Promise<void> {
  await assertCanEdit();
  const id = z.uuid().parse(formData.get("id"));
  const [row] = await getDb()
    .delete(schema.quotes)
    .where(eq(schema.quotes.id, id))
    .returning({ opportunityId: schema.quotes.opportunityId });
  refresh(row?.opportunityId);
}

// ---- Guarantees (bid security, performance bond, advance payment) -------

export async function addGuaranteeAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const user = await assertCanEdit();
    const opportunityId = z.uuid().parse(formData.get("opportunityId"));
    const kind = z.enum(guaranteeKind.enumValues, "Choose the type of guarantee.").parse(formData.get("kind"));
    const issuer = requiredText("the bank or insurer", 150).parse(formData.get("issuer"));
    const reference = optionalText(100).parse(String(formData.get("reference") ?? ""));
    const amountKobo = requiredMoney("the amount").parse(String(formData.get("amount") ?? ""));
    const expiryDate = optionalDate.parse(String(formData.get("expiryDate") ?? ""));
    await getDb().insert(schema.guarantees).values({ opportunityId, kind, issuer, reference, amountKobo, expiryDate });
    await recordAudit({ actorId: user.id, action: "guarantee_added", entityType: "opportunity", entityId: opportunityId, summary: `${user.name} recorded a ${kind.replace(/_/g, " ")} from ${issuer} on "${await opportunityTitle(opportunityId)}"` });
    refresh(opportunityId);
    return { ok: "Guarantee recorded." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function setGuaranteeStatusAction(formData: FormData): Promise<void> {
  await assertCanEdit();
  const id = z.uuid().parse(formData.get("id"));
  const status = z.enum(guaranteeStatus.enumValues).parse(formData.get("status"));
  const [row] = await getDb()
    .update(schema.guarantees)
    .set({ status })
    .where(eq(schema.guarantees.id, id))
    .returning({ opportunityId: schema.guarantees.opportunityId });
  refresh(row?.opportunityId);
}

export async function removeGuaranteeAction(formData: FormData): Promise<void> {
  await assertCanEdit();
  const id = z.uuid().parse(formData.get("id"));
  const [row] = await getDb()
    .delete(schema.guarantees)
    .where(eq(schema.guarantees.id, id))
    .returning({ opportunityId: schema.guarantees.opportunityId });
  refresh(row?.opportunityId);
}

// ---- Approval and submission --------------------------------------------

/** Management sign-off before the bid goes out. Admins only. */
export async function approveBidAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const user = await assertAdmin();
    const id = z.uuid().parse(formData.get("id"));
    const note = optionalText(1000).parse(String(formData.get("note") ?? ""));
    const [opp] = await getDb()
      .update(schema.opportunities)
      .set({ approvedById: user.id, approvedAt: new Date(), approvalNote: note, stage: "preparing", updatedAt: new Date() })
      .where(and(eq(schema.opportunities.id, id), isNull(schema.opportunities.submittedAt)))
      .returning({ title: schema.opportunities.title });
    if (!opp) throw new UserFacingError("This bid has already been submitted.");
    await recordAudit({ actorId: user.id, action: "bid_approved", entityType: "opportunity", entityId: id, summary: `${user.name} approved "${opp.title}" for submission` });
    refresh(id);
    return { ok: "Approved for submission." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function withdrawApprovalAction(formData: FormData): Promise<void> {
  const user = await assertAdmin();
  const id = z.uuid().parse(formData.get("id"));
  const [opp] = await getDb()
    .update(schema.opportunities)
    .set({ approvedById: null, approvedAt: null, approvalNote: null, updatedAt: new Date() })
    .where(and(eq(schema.opportunities.id, id), isNull(schema.opportunities.submittedAt)))
    .returning({ title: schema.opportunities.title });
  if (opp) {
    await recordAudit({ actorId: user.id, action: "bid_approval_withdrawn", entityType: "opportunity", entityId: id, summary: `${user.name} withdrew approval for "${opp.title}"` });
  }
  refresh(id);
}

export async function recordSubmissionAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const user = await assertCanEdit();
    const id = z.uuid().parse(formData.get("id"));
    const submittedAt = optionalDateTime.parse(String(formData.get("submittedAt") ?? "")) ?? new Date();
    const submissionMethod = optionalText(100).parse(String(formData.get("submissionMethod") ?? ""));
    const submissionReference = optionalText(150).parse(String(formData.get("submissionReference") ?? ""));
    const db = getDb();
    const [current] = await db
      .select({ approvedAt: schema.opportunities.approvedAt, title: schema.opportunities.title })
      .from(schema.opportunities)
      .where(eq(schema.opportunities.id, id))
      .limit(1);
    if (!current) throw new UserFacingError("Bid not found.");
    if (!current.approvedAt) throw new UserFacingError("This bid needs management approval before it's submitted.");
    await db
      .update(schema.opportunities)
      .set({ stage: "submitted", submittedAt, submittedById: user.id, submissionMethod, submissionReference, updatedAt: new Date() })
      .where(eq(schema.opportunities.id, id));
    await recordAudit({ actorId: user.id, action: "bid_submitted", entityType: "opportunity", entityId: id, summary: `${user.name} recorded the submission of "${current.title}"` });
    refresh(id);
    return { ok: "Submission recorded." };
  } catch (error) {
    return toActionError(error);
  }
}

// ---- Bid opening and outcome ---------------------------------------------

export async function addOpeningResultAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await assertCanEdit();
    const opportunityId = z.uuid().parse(formData.get("opportunityId"));
    const bidderName = requiredText("the bidder's name", 200).parse(formData.get("bidderName"));
    const priceKobo = optionalMoney.parse(String(formData.get("price") ?? ""));
    const isUs = formData.get("isUs") === "on";
    const notes = optionalText(500).parse(String(formData.get("notes") ?? ""));
    await getDb().insert(schema.bidOpeningResults).values({ opportunityId, bidderName, priceKobo, isUs, notes });
    refresh(opportunityId);
    return { ok: "Bid opening result added." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function removeOpeningResultAction(formData: FormData): Promise<void> {
  await assertCanEdit();
  const id = z.uuid().parse(formData.get("id"));
  const [row] = await getDb()
    .delete(schema.bidOpeningResults)
    .where(eq(schema.bidOpeningResults.id, id))
    .returning({ opportunityId: schema.bidOpeningResults.opportunityId });
  refresh(row?.opportunityId);
}

export async function recordOutcomeAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const user = await assertCanEdit();
    const id = z.uuid().parse(formData.get("id"));
    const outcome = z.enum(["won", "lost", "cancelled"], "Choose the outcome.").parse(formData.get("outcome"));
    const outcomeNote = optionalText(2000).parse(String(formData.get("outcomeNote") ?? ""));
    const [opp] = await getDb()
      .update(schema.opportunities)
      .set({ stage: outcome, outcomeNote, updatedAt: new Date() })
      .where(eq(schema.opportunities.id, id))
      .returning({ title: schema.opportunities.title });
    if (!opp) throw new UserFacingError("Bid not found.");
    await recordAudit({ actorId: user.id, action: `bid_${outcome}`, entityType: "opportunity", entityId: id, summary: `${user.name} marked "${opp.title}" as ${outcome === "won" ? "awarded" : outcome}` });
    refresh(id);
    return { ok: outcome === "won" ? "Congratulations! Now create the contract." : "Outcome recorded." };
  } catch (error) {
    return toActionError(error);
  }
}

// ---- Contract --------------------------------------------------------------

export async function createContractAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let contractId: string;
  try {
    const user = await assertCanEdit();
    const opportunityId = z.uuid().parse(formData.get("opportunityId"));
    const contractSumKobo = requiredMoney("the contract sum").parse(String(formData.get("contractSum") ?? ""));
    const contractNumber = optionalText(120).parse(String(formData.get("contractNumber") ?? ""));
    const awardDate = optionalDate.parse(String(formData.get("awardDate") ?? "")) ?? todayIn();
    const db = getDb();
    const [opp] = await db
      .select({ title: schema.opportunities.title, stage: schema.opportunities.stage })
      .from(schema.opportunities)
      .where(eq(schema.opportunities.id, opportunityId))
      .limit(1);
    if (!opp) throw new UserFacingError("Bid not found.");
    if (opp.stage !== "won") throw new UserFacingError("Mark the bid as awarded first.");
    const [existing] = await db.select({ id: schema.contracts.id }).from(schema.contracts).where(eq(schema.contracts.opportunityId, opportunityId)).limit(1);
    if (existing) throw new UserFacingError("This bid already has a contract.");
    const [contract] = await db
      .insert(schema.contracts)
      .values({ opportunityId, contractSumKobo, contractNumber, awardDate, retentionPercent: 5, mobilizationPercent: 15 })
      .returning({ id: schema.contracts.id });
    contractId = contract.id;
    await recordAudit({ actorId: user.id, action: "contract_created", entityType: "contract", entityId: contract.id, summary: `${user.name} created the contract for "${opp.title}"` });
  } catch (error) {
    return toActionError(error);
  }
  refresh();
  redirect(`/contracts/${contractId}?created=1`);
}

export async function deleteOpportunityAction(formData: FormData): Promise<void> {
  const user = await assertAdmin();
  const id = z.uuid().parse(formData.get("id"));
  const db = getDb();
  const [contract] = await db.select({ id: schema.contracts.id }).from(schema.contracts).where(eq(schema.contracts.opportunityId, id)).limit(1);
  if (contract) redirect(`/opportunities/${id}?error=has-contract`);
  const [opp] = await db
    .delete(schema.opportunities)
    .where(and(eq(schema.opportunities.id, id), ne(schema.opportunities.stage, "won")))
    .returning({ title: schema.opportunities.title });
  if (!opp) redirect(`/opportunities/${id}?error=awarded`);
  await recordAudit({ actorId: user.id, action: "opportunity_deleted", entityType: "opportunity", entityId: id, summary: `${user.name} deleted bid "${opp.title}"` });
  refresh();
  redirect("/opportunities?deleted=1");
}

/** Copies a bid (e.g. the same tender under another company, or a re-advertised tender). */
export async function duplicateOpportunityAction(formData: FormData): Promise<void> {
  const user = await assertCanEdit();
  const id = z.uuid().parse(formData.get("id"));
  const companyId = optionalUuid.parse(String(formData.get("companyId") ?? ""));
  const db = getDb();
  const [src] = await db.select().from(schema.opportunities).where(eq(schema.opportunities.id, id)).limit(1);
  if (!src) redirect("/opportunities");
  if (companyId) await assertCompany(companyId);
  const [copy] = await db
    .insert(schema.opportunities)
    .values({
      companyId: companyId ?? src.companyId,
      title: src.title,
      buyer: src.buyer,
      referenceNumber: src.referenceNumber,
      location: src.location,
      category: src.category,
      procurementMethod: src.procurementMethod,
      sourceOfAdvert: src.sourceOfAdvert,
      submissionDeadline: src.submissionDeadline,
      bidOpeningAt: src.bidOpeningAt,
      preBidMeetingAt: src.preBidMeetingAt,
      siteVisitAt: src.siteVisitAt,
      clarificationDeadline: src.clarificationDeadline,
      bidValidityDays: src.bidValidityDays,
      estimatedValueKobo: src.estimatedValueKobo,
      tenderFeeKobo: src.tenderFeeKobo,
      notes: src.notes,
      ownerId: user.id,
      createdById: user.id,
    })
    .returning({ id: schema.opportunities.id });
  const reqs = await db
    .select({ label: schema.opportunityRequirements.label })
    .from(schema.opportunityRequirements)
    .where(eq(schema.opportunityRequirements.opportunityId, id))
    .orderBy(desc(schema.opportunityRequirements.createdAt));
  if (reqs.length > 0) {
    await db.insert(schema.opportunityRequirements).values(reqs.reverse().map((r) => ({ opportunityId: copy.id, label: r.label })));
    // Re-link to the new company's documents where a standard type matches.
    await addStandardRequirementsLinks(copy.id);
  }
  await recordAudit({ actorId: user.id, action: "opportunity_duplicated", entityType: "opportunity", entityId: copy.id, summary: `${user.name} copied bid "${src.title}"` });
  refresh();
  redirect(`/opportunities/${copy.id}?saved=1`);
}

async function addStandardRequirementsLinks(opportunityId: string) {
  const db = getDb();
  const [opp] = await db.select({ companyId: schema.opportunities.companyId }).from(schema.opportunities).where(eq(schema.opportunities.id, opportunityId)).limit(1);
  if (!opp) return;
  const docs = await db
    .select({ id: schema.complianceDocuments.id, docType: schema.complianceDocuments.docType })
    .from(schema.complianceDocuments)
    .where(and(isNull(schema.complianceDocuments.archivedAt), eq(schema.complianceDocuments.companyId, opp.companyId)))
    .orderBy(sql`${schema.complianceDocuments.expiryDate} desc nulls first`);
  const reqs = await db
    .select({ id: schema.opportunityRequirements.id, label: schema.opportunityRequirements.label })
    .from(schema.opportunityRequirements)
    .where(and(eq(schema.opportunityRequirements.opportunityId, opportunityId), isNull(schema.opportunityRequirements.documentId)));
  for (const r of reqs) {
    const std = STANDARD_REQUIREMENTS.find((s) => s.label === r.label);
    const doc = std ? docs.find((d) => d.docType === std.docType) : undefined;
    if (doc) await db.update(schema.opportunityRequirements).set({ documentId: doc.id }).where(eq(schema.opportunityRequirements.id, r.id));
  }
}
