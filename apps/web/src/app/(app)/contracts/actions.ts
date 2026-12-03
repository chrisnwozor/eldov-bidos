"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { type ActionState, toActionError, UserFacingError } from "@/lib/action-state";
import { assertCanEdit } from "@/lib/auth/dal";
import { todayIn } from "@/lib/dates";
import { fields, optionalDate, optionalMoney, optionalPercent, optionalText, requiredDate, requiredMoney, requiredText } from "@/lib/forms";
import { recordAudit } from "@/lib/settings";

function refresh(contractId?: string) {
  revalidatePath("/contracts");
  revalidatePath("/");
  revalidatePath("/reports");
  if (contractId) revalidatePath(`/contracts/${contractId}`);
}

const contractSchema = z.object({
  contractNumber: optionalText(120),
  contractSum: requiredMoney("the contract sum"),
  awardDate: optionalDate,
  signedDate: optionalDate,
  startDate: optionalDate,
  completionDate: optionalDate,
  mobilizationPercent: optionalPercent,
  retentionPercent: optionalPercent,
  defectsLiabilityEnd: optionalDate,
  status: z.enum(schema.contractStatus.enumValues),
  notes: optionalText(5000),
});
const CONTRACT_KEYS = [
  "contractNumber",
  "contractSum",
  "awardDate",
  "signedDate",
  "startDate",
  "completionDate",
  "mobilizationPercent",
  "retentionPercent",
  "defectsLiabilityEnd",
  "status",
  "notes",
] as const;

export async function updateContractAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const user = await assertCanEdit();
    const id = z.uuid().parse(formData.get("id"));
    const { contractSum, ...rest } = contractSchema.parse(fields(formData, CONTRACT_KEYS));
    if (rest.startDate && rest.completionDate && rest.completionDate < rest.startDate) {
      throw new UserFacingError("Completion date can't be before the start date.");
    }
    const [row] = await getDb()
      .update(schema.contracts)
      .set({ ...rest, contractSumKobo: contractSum, updatedAt: new Date() })
      .where(eq(schema.contracts.id, id))
      .returning({ id: schema.contracts.id });
    if (!row) throw new UserFacingError("Contract not found.");
    await recordAudit({ actorId: user.id, action: "contract_updated", entityType: "contract", entityId: id, summary: `${user.name} updated a contract` });
    refresh(id);
    return { ok: "Contract saved." };
  } catch (error) {
    return toActionError(error);
  }
}

// ---- Milestones ------------------------------------------------------------

export async function addMilestoneAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await assertCanEdit();
    const contractId = z.uuid().parse(formData.get("contractId"));
    const title = requiredText("the milestone", 300).parse(String(formData.get("title") ?? ""));
    const dueDate = optionalDate.parse(String(formData.get("dueDate") ?? ""));
    await getDb().insert(schema.milestones).values({ contractId, title, dueDate });
    refresh(contractId);
    return { ok: "Milestone added." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function toggleMilestoneAction(formData: FormData): Promise<void> {
  await assertCanEdit();
  const id = z.uuid().parse(formData.get("id"));
  const done = formData.get("done") === "true";
  const [row] = await getDb()
    .update(schema.milestones)
    .set({ done, completedOn: done ? todayIn() : null })
    .where(eq(schema.milestones.id, id))
    .returning({ contractId: schema.milestones.contractId });
  if (row) refresh(row.contractId);
}

export async function removeMilestoneAction(formData: FormData): Promise<void> {
  await assertCanEdit();
  const id = z.uuid().parse(formData.get("id"));
  const [row] = await getDb().delete(schema.milestones).where(eq(schema.milestones.id, id)).returning({ contractId: schema.milestones.contractId });
  if (row) refresh(row.contractId);
}

// ---- Invoices and payments ------------------------------------------------

export async function addInvoiceAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const user = await assertCanEdit();
    const contractId = z.uuid().parse(formData.get("contractId"));
    const input = z
      .object({
        invoiceNumber: requiredText("the invoice / certificate number", 100),
        description: optionalText(300),
        amount: requiredMoney("the invoice amount"),
        issuedOn: requiredDate("the invoice date"),
      })
      .parse(fields(formData, ["invoiceNumber", "description", "amount", "issuedOn"]));
    const db = getDb();
    const [dup] = await db
      .select({ id: schema.invoices.id })
      .from(schema.invoices)
      .where(and(eq(schema.invoices.contractId, contractId), eq(schema.invoices.invoiceNumber, input.invoiceNumber)))
      .limit(1);
    if (dup) throw new UserFacingError("An invoice with that number already exists on this contract.");
    const [row] = await db
      .insert(schema.invoices)
      .values({ contractId, invoiceNumber: input.invoiceNumber, description: input.description, amountKobo: input.amount, issuedOn: input.issuedOn })
      .returning({ id: schema.invoices.id });
    await recordAudit({ actorId: user.id, action: "invoice_added", entityType: "invoice", entityId: row.id, summary: `${user.name} added invoice ${input.invoiceNumber}` });
    refresh(contractId);
    return { ok: "Invoice added." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function updateInvoiceStatusAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const user = await assertCanEdit();
    const id = z.uuid().parse(formData.get("id"));
    const status = z.enum(schema.invoiceStatus.enumValues).parse(formData.get("status"));
    const paidAmount = optionalMoney.parse(String(formData.get("paidAmount") ?? ""));
    const paidOn = optionalDate.parse(String(formData.get("paidOn") ?? ""));
    const db = getDb();
    const [inv] = await db.select().from(schema.invoices).where(eq(schema.invoices.id, id)).limit(1);
    if (!inv) throw new UserFacingError("Invoice not found.");
    const update =
      status === "paid"
        ? { status, paidAmountKobo: paidAmount ?? inv.amountKobo, paidOn: paidOn ?? todayIn() }
        : { status, paidAmountKobo: null, paidOn: null };
    await db.update(schema.invoices).set(update).where(eq(schema.invoices.id, id));
    await recordAudit({ actorId: user.id, action: "invoice_status", entityType: "invoice", entityId: id, summary: `${user.name} marked invoice ${inv.invoiceNumber} as ${status}` });
    refresh(inv.contractId);
    return { ok: "Invoice updated." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function removeInvoiceAction(formData: FormData): Promise<void> {
  await assertCanEdit();
  const id = z.uuid().parse(formData.get("id"));
  const [row] = await getDb().delete(schema.invoices).where(eq(schema.invoices.id, id)).returning({ contractId: schema.invoices.contractId });
  if (row) refresh(row.contractId);
}
