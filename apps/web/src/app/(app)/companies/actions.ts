"use server";

import { and, count, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { type ActionState, toActionError, UserFacingError } from "@/lib/action-state";
import { assertAdmin, assertCanEdit } from "@/lib/auth/dal";
import { fields, optionalText, requiredText } from "@/lib/forms";
import { recordAudit } from "@/lib/settings";

const companySchema = z.object({
  name: requiredText("the company name", 150),
  rcNumber: optionalText(40),
  tin: optionalText(40),
  address: optionalText(300),
  contactPhone: optionalText(40),
  contactEmail: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v.toLowerCase()))
    .pipe(z.email("Enter a valid email.").nullable()),
  notes: optionalText(2000),
});

const KEYS = ["name", "rcNumber", "tin", "address", "contactPhone", "contactEmail", "notes"] as const;

export async function createCompanyAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let id: string;
  try {
    const user = await assertCanEdit();
    const input = companySchema.parse(fields(formData, KEYS));
    const [company] = await getDb().insert(schema.companies).values(input).returning({ id: schema.companies.id });
    id = company.id;
    await recordAudit({ actorId: user.id, action: "company_created", entityType: "company", entityId: id, summary: `${user.name} added company ${input.name}` });
  } catch (error) {
    return toActionError(error);
  }
  revalidatePath("/", "layout");
  redirect(`/companies/${id}?saved=1`);
}

export async function updateCompanyAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const user = await assertCanEdit();
    const id = z.uuid().parse(formData.get("id"));
    const input = companySchema.parse(fields(formData, KEYS));
    const [row] = await getDb().update(schema.companies).set(input).where(eq(schema.companies.id, id)).returning({ id: schema.companies.id });
    if (!row) throw new UserFacingError("Company not found.");
    await recordAudit({ actorId: user.id, action: "company_updated", entityType: "company", entityId: id, summary: `${user.name} updated company ${input.name}` });
    revalidatePath("/", "layout");
    return { ok: "Changes saved." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function archiveCompanyAction(formData: FormData): Promise<void> {
  const user = await assertAdmin();
  const id = z.uuid().parse(formData.get("id"));
  const db = getDb();
  const [{ active }] = await db
    .select({ active: count() })
    .from(schema.companies)
    .where(isNull(schema.companies.archivedAt));
  if (active <= 1) redirect(`/companies/${id}?error=last`);
  const [company] = await db
    .update(schema.companies)
    .set({ archivedAt: new Date() })
    .where(and(eq(schema.companies.id, id), isNull(schema.companies.archivedAt)))
    .returning({ name: schema.companies.name });
  if (company) {
    await recordAudit({ actorId: user.id, action: "company_archived", entityType: "company", entityId: id, summary: `${user.name} archived company ${company.name}` });
  }
  revalidatePath("/", "layout");
  redirect("/companies?archived=1");
}
