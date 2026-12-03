import type { ComplianceDocument } from "@/db/schema";
import { DOCUMENT_TYPES } from "@/lib/compliance";
import { Field, Input, Select, Textarea } from "./ui";

export function DocumentFields({
  doc,
  users,
  companies,
  defaultCompanyId,
}: {
  doc?: Pick<ComplianceDocument, "companyId" | "docType" | "title" | "referenceNumber" | "issuingAuthority" | "issueDate" | "expiryDate" | "ownerId" | "notes">;
  users: { id: string; name: string }[];
  companies: { id: string; name: string }[];
  defaultCompanyId?: string;
}) {
  const companyValue = doc?.companyId ?? defaultCompanyId ?? (companies.length === 1 ? companies[0].id : "");
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Company" htmlFor="companyId" className="sm:col-span-2" hint="Which company this certificate belongs to.">
        <Select id="companyId" name="companyId" defaultValue={companyValue} required>
          <option value="" disabled>Choose a company…</option>
          {companies.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
      </Field>
      <Field label="Document type" htmlFor="docType">
        <Select id="docType" name="docType" defaultValue={doc?.docType ?? ""} required>
          <option value="" disabled>Choose a type…</option>
          {DOCUMENT_TYPES.map((t) => (
            <option key={t.type} value={t.type}>{t.type}</option>
          ))}
        </Select>
      </Field>
      <Field label="Title" htmlFor="title" hint="Leave blank to use the document type.">
        <Input id="title" name="title" defaultValue={doc?.title ?? ""} placeholder="e.g. Tax Clearance Certificate 2026" maxLength={200} />
      </Field>
      <Field label="Certificate / reference number" htmlFor="referenceNumber">
        <Input id="referenceNumber" name="referenceNumber" defaultValue={doc?.referenceNumber ?? ""} maxLength={100} />
      </Field>
      <Field label="Issued by" htmlFor="issuingAuthority">
        <Input id="issuingAuthority" name="issuingAuthority" defaultValue={doc?.issuingAuthority ?? ""} placeholder="e.g. Federal Inland Revenue Service" maxLength={150} />
      </Field>
      <Field label="Issue date" htmlFor="issueDate">
        <Input id="issueDate" name="issueDate" type="date" defaultValue={doc?.issueDate ?? ""} />
      </Field>
      <Field label="Expiry date" htmlFor="expiryDate" hint="Leave blank if the document never expires.">
        <Input id="expiryDate" name="expiryDate" type="date" defaultValue={doc?.expiryDate ?? ""} />
      </Field>
      <Field label="Responsible person" htmlFor="ownerId" hint="Who renews this document.">
        <Select id="ownerId" name="ownerId" defaultValue={doc?.ownerId ?? ""}>
          <option value="">Not assigned</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </Select>
      </Field>
      <Field label="Notes" htmlFor="notes" className="sm:col-span-2">
        <Textarea id="notes" name="notes" defaultValue={doc?.notes ?? ""} maxLength={2000} />
      </Field>
    </div>
  );
}
