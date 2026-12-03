"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { type ActionState, toActionError, UserFacingError } from "@/lib/action-state";
import { assertAdmin, assertCanEdit } from "@/lib/auth/dal";
import { DOCUMENT_TYPES } from "@/lib/compliance";
import { isDateKey } from "@/lib/dates";
import { recordAudit } from "@/lib/settings";
import { storeFile, validateUpload } from "@/lib/storage";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v));

const optionalDate = z
  .string()
  .trim()
  .refine((v) => v === "" || isDateKey(v), "Enter a valid date.")
  .transform((v) => (v === "" ? null : v));

const documentSchema = z
  .object({
    companyId: z.uuid("Choose a company."),
    docType: z.string().refine((v) => DOCUMENT_TYPES.some((t) => t.type === v), "Choose a document type."),
    title: optionalText(200),
    referenceNumber: optionalText(100),
    issuingAuthority: optionalText(150),
    issueDate: optionalDate,
    expiryDate: optionalDate,
    ownerId: z
      .string()
      .transform((v) => (v === "" ? null : v))
      .pipe(z.uuid().nullable()),
    notes: optionalText(2000),
  })
  .refine((v) => !v.issueDate || !v.expiryDate || v.expiryDate >= v.issueDate, {
    message: "The expiry date can't be before the issue date.",
  });

function readForm(formData: FormData) {
  const input = documentSchema.parse({
    companyId: String(formData.get("companyId") ?? ""),
    docType: String(formData.get("docType") ?? ""),
    title: String(formData.get("title") ?? ""),
    referenceNumber: String(formData.get("referenceNumber") ?? ""),
    issuingAuthority: String(formData.get("issuingAuthority") ?? ""),
    issueDate: String(formData.get("issueDate") ?? ""),
    expiryDate: String(formData.get("expiryDate") ?? ""),
    ownerId: String(formData.get("ownerId") ?? ""),
    notes: String(formData.get("notes") ?? ""),
  });
  const meta = DOCUMENT_TYPES.find((t) => t.type === input.docType);
  return {
    ...input,
    title: input.title ?? input.docType,
    category: meta?.category ?? "Other",
  };
}

async function assertCompany(companyId: string) {
  const [company] = await getDb()
    .select({ id: schema.companies.id })
    .from(schema.companies)
    .where(and(eq(schema.companies.id, companyId), isNull(schema.companies.archivedAt)))
    .limit(1);
  if (!company) throw new UserFacingError("Choose a company.");
}

function uploadedFile(formData: FormData): File | null {
  const file = formData.get("file");
  return file instanceof File && file.size > 0 ? file : null;
}

export async function createDocumentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let newId: string;
  try {
    const user = await assertCanEdit();
    const input = readForm(formData);
    await assertCompany(input.companyId);
    const file = uploadedFile(formData);
    if (file) {
      const problem = await validateUpload(file);
      if (problem) throw new UserFacingError(problem);
    }

    const db = getDb();
    const [doc] = await db
      .insert(schema.complianceDocuments)
      .values({ ...input, createdById: user.id })
      .returning({ id: schema.complianceDocuments.id, title: schema.complianceDocuments.title });
    newId = doc.id;

    if (file) {
      const stored = await storeFile(`documents/${doc.id}`, file);
      await db.insert(schema.documentFiles).values({ documentId: doc.id, ...stored, uploadedById: user.id });
    }
    await recordAudit({ actorId: user.id, action: "document_created", entityType: "document", entityId: doc.id, summary: `${user.name} added ${doc.title}` });
  } catch (error) {
    return toActionError(error);
  }
  revalidatePath("/", "layout");
  redirect(`/documents/${newId}?saved=1`);
}

export async function updateDocumentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const user = await assertCanEdit();
    const id = z.uuid().parse(formData.get("id"));
    const input = readForm(formData);
    await assertCompany(input.companyId);
    const [doc] = await getDb()
      .update(schema.complianceDocuments)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(schema.complianceDocuments.id, id))
      .returning({ id: schema.complianceDocuments.id, title: schema.complianceDocuments.title });
    if (!doc) throw new UserFacingError("Document not found.");
    await recordAudit({ actorId: user.id, action: "document_updated", entityType: "document", entityId: id, summary: `${user.name} updated ${doc.title}` });
    revalidatePath("/", "layout");
    return { ok: "Changes saved." };
  } catch (error) {
    return toActionError(error);
  }
}

/** Uploads a new version. The previous file is kept as history. */
export async function uploadDocumentFileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const user = await assertCanEdit();
    const id = z.uuid().parse(formData.get("id"));
    const file = uploadedFile(formData);
    if (!file) throw new UserFacingError("Choose a file to upload.");
    const problem = await validateUpload(file);
    if (problem) throw new UserFacingError(problem);

    const db = getDb();
    const [doc] = await db
      .select({ id: schema.complianceDocuments.id, title: schema.complianceDocuments.title })
      .from(schema.complianceDocuments)
      .where(eq(schema.complianceDocuments.id, id))
      .limit(1);
    if (!doc) throw new UserFacingError("Document not found.");

    const stored = await storeFile(`documents/${doc.id}`, file);
    await db.transaction(async (tx) => {
      await tx
        .update(schema.documentFiles)
        .set({ isCurrent: false })
        .where(and(eq(schema.documentFiles.documentId, doc.id), eq(schema.documentFiles.isCurrent, true)));
      await tx.insert(schema.documentFiles).values({ documentId: doc.id, ...stored, uploadedById: user.id });
      await tx.update(schema.complianceDocuments).set({ updatedAt: new Date() }).where(eq(schema.complianceDocuments.id, doc.id));
    });
    await recordAudit({ actorId: user.id, action: "document_file_uploaded", entityType: "document", entityId: doc.id, summary: `${user.name} uploaded ${stored.originalName} to ${doc.title}` });
    revalidatePath("/", "layout");
    return { ok: "File uploaded." };
  } catch (error) {
    return toActionError(error);
  }
}

/** Archiving hides the document and stops alerts, but keeps its files and history. */
export async function archiveDocumentAction(formData: FormData): Promise<void> {
  const user = await assertAdmin();
  const id = z.uuid().parse(formData.get("id"));
  const [doc] = await getDb()
    .update(schema.complianceDocuments)
    .set({ archivedAt: new Date(), updatedAt: new Date() })
    .where(eq(schema.complianceDocuments.id, id))
    .returning({ title: schema.complianceDocuments.title });
  if (doc) {
    await recordAudit({ actorId: user.id, action: "document_archived", entityType: "document", entityId: id, summary: `${user.name} archived ${doc.title}` });
  }
  revalidatePath("/", "layout");
  redirect("/documents?archived=1");
}
