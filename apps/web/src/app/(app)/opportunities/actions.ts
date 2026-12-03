"use server";

import { and, desc, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { opportunityStage } from "@/db/schema";
import { type ActionState, toActionError, UserFacingError } from "@/lib/action-state";
import { assertAdmin, assertCanEdit } from "@/lib/auth/dal";
import { fromLocalDateTime, isDateKey } from "@/lib/dates";
import { nairaToKobo } from "@/lib/money";
import { STANDARD_REQUIREMENTS } from "@/lib/readiness";
import { recordAudit } from "@/lib/settings";

const optionalText = (max: number) =>
  z.string().trim().max(max).transform((v) => (v === "" ? null : v));

const optionalUuid = z
  .string()
  .transform((v) => (v === "" ? null : v))
  .pipe(z.uuid().nullable());

const opportunitySchema = z.object({
  title: z.string().trim().min(3, "Enter the tender title.").max(250),
  buyer: z.string().trim().min(2, "Enter the procuring entity.").max(200),
  referenceNumber: optionalText(120),
  location: optionalText(120),
  submissionDeadline: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      try {
        return fromLocalDateTime(v);
      } catch {
        ctx.addIssue({ code: "custom", message: "Enter a valid deadline." });
        return z.NEVER;
      }
    }),
  estimatedValue: z
    .string()
    .trim()
    .transform((v, ctx) => {
      try {
        return nairaToKobo(v);
      } catch (error) {
        ctx.addIssue({ code: "custom", message: error instanceof Error ? error.message : "Invalid amount." });
        return z.NEVER;
      }
    }),
  ownerId: optionalUuid,
  notes: optionalText(4000),
});

function readOpportunity(formData: FormData) {
  const input = opportunitySchema.parse({
    title: String(formData.get("title") ?? ""),
    buyer: String(formData.get("buyer") ?? ""),
    referenceNumber: String(formData.get("referenceNumber") ?? ""),
    location: String(formData.get("location") ?? ""),
    submissionDeadline: String(formData.get("submissionDeadline") ?? ""),
    estimatedValue: String(formData.get("estimatedValue") ?? ""),
    ownerId: String(formData.get("ownerId") ?? ""),
    notes: String(formData.get("notes") ?? ""),
  });
  const { estimatedValue, ...rest } = input;
  return { ...rest, estimatedValueKobo: estimatedValue };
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
    const db = getDb();
    const [opp] = await db
      .insert(schema.opportunities)
      .values({ ...input, ownerId: input.ownerId ?? user.id, createdById: user.id })
      .returning({ id: schema.opportunities.id, title: schema.opportunities.title });
    newId = opp.id;

    if (formData.get("addStandard") === "on") {
      await addStandardRequirements(opp.id);
    }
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
    const [opp] = await getDb()
      .update(schema.opportunities)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(schema.opportunities.id, id))
      .returning({ title: schema.opportunities.title });
    if (!opp) throw new UserFacingError("Bid not found.");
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

/** Adds the usual eligibility documents and links each to the matching vault document. */
async function addStandardRequirements(opportunityId: string) {
  const db = getDb();
  const docs = await db
    .select({ id: schema.complianceDocuments.id, docType: schema.complianceDocuments.docType, expiryDate: schema.complianceDocuments.expiryDate })
    .from(schema.complianceDocuments)
    .where(isNull(schema.complianceDocuments.archivedAt))
    .orderBy(desc(schema.complianceDocuments.expiryDate));
  const existing = await db
    .select({ label: schema.opportunityRequirements.label })
    .from(schema.opportunityRequirements)
    .where(eq(schema.opportunityRequirements.opportunityId, opportunityId));
  const have = new Set(existing.map((e) => e.label));

  const rows = STANDARD_REQUIREMENTS.filter((r) => !have.has(r.label)).map((r) => ({
    opportunityId,
    label: r.label,
    // Latest-expiring document of that type (ordered above).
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

export async function addRequirementAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await assertCanEdit();
    const opportunityId = z.uuid().parse(formData.get("opportunityId"));
    const label = z.string().trim().min(2, "Describe the requirement.").max(250).parse(formData.get("label"));
    const documentId = optionalUuid.parse(String(formData.get("documentId") ?? ""));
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
  const [req] = await getDb()
    .update(schema.opportunityRequirements)
    .set({ documentId })
    .where(eq(schema.opportunityRequirements.id, id))
    .returning({ opportunityId: schema.opportunityRequirements.opportunityId });
  refresh(req?.opportunityId);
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
    const title = z.string().trim().min(2, "Describe the task.").max(250).parse(formData.get("title"));
    const assigneeId = optionalUuid.parse(String(formData.get("assigneeId") ?? ""));
    const dueRaw = String(formData.get("dueDate") ?? "").trim();
    if (dueRaw && !isDateKey(dueRaw)) throw new UserFacingError("Enter a valid due date.");
    await getDb().insert(schema.tasks).values({ opportunityId, title, assigneeId, dueDate: dueRaw || null });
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

export async function deleteOpportunityAction(formData: FormData): Promise<void> {
  const user = await assertAdmin();
  const id = z.uuid().parse(formData.get("id"));
  const [opp] = await getDb()
    .delete(schema.opportunities)
    .where(and(eq(schema.opportunities.id, id)))
    .returning({ title: schema.opportunities.title });
  if (opp) {
    await recordAudit({ actorId: user.id, action: "opportunity_deleted", entityType: "opportunity", entityId: id, summary: `${user.name} deleted bid "${opp.title}"` });
  }
  refresh();
  redirect("/opportunities?deleted=1");
}
