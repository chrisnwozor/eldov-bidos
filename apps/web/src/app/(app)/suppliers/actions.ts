"use server";

import { count, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { type ActionState, toActionError, UserFacingError } from "@/lib/action-state";
import { assertCanEdit } from "@/lib/auth/dal";
import { fields, optionalText, requiredText } from "@/lib/forms";
import { recordAudit } from "@/lib/settings";

const supplierSchema = z.object({
  name: requiredText("the supplier's name", 150),
  category: optionalText(100),
  contactName: optionalText(100),
  phone: optionalText(40),
  email: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v.toLowerCase()))
    .pipe(z.email("Enter a valid email.").nullable()),
  notes: optionalText(1000),
});
const KEYS = ["name", "category", "contactName", "phone", "email", "notes"] as const;

export async function createSupplierAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const user = await assertCanEdit();
    const input = supplierSchema.parse(fields(formData, KEYS));
    const [row] = await getDb().insert(schema.suppliers).values(input).returning({ id: schema.suppliers.id });
    await recordAudit({ actorId: user.id, action: "supplier_created", entityType: "supplier", entityId: row.id, summary: `${user.name} added supplier ${input.name}` });
    revalidatePath("/suppliers");
    return { ok: `${input.name} added.` };
  } catch (error) {
    return toActionError(error);
  }
}

export async function updateSupplierAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await assertCanEdit();
    const id = z.uuid().parse(formData.get("id"));
    const input = supplierSchema.parse(fields(formData, KEYS));
    const [row] = await getDb().update(schema.suppliers).set(input).where(eq(schema.suppliers.id, id)).returning({ id: schema.suppliers.id });
    if (!row) throw new UserFacingError("Supplier not found.");
    revalidatePath("/suppliers");
    return { ok: "Saved." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function deleteSupplierAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await assertCanEdit();
    const id = z.uuid().parse(formData.get("id"));
    const db = getDb();
    const [{ used }] = await db.select({ used: count() }).from(schema.quotes).where(eq(schema.quotes.supplierId, id));
    if (used > 0) throw new UserFacingError("This supplier has quotes on bids, so it can't be deleted.");
    await db.delete(schema.suppliers).where(eq(schema.suppliers.id, id));
    revalidatePath("/suppliers");
    return { ok: "Supplier deleted." };
  } catch (error) {
    return toActionError(error);
  }
}
