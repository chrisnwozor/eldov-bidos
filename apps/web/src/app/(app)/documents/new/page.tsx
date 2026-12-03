import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { DocumentFields } from "@/components/document-fields";
import { ButtonLink, Card, Field, Input, PageHeader } from "@/components/ui";
import { canEdit, requireUser } from "@/lib/auth/dal";
import { listActiveUsers, listCompanies } from "@/lib/queries";
import { ACCEPT_ATTRIBUTE, MAX_UPLOAD_BYTES } from "@/lib/storage";
import { createDocumentAction } from "../actions";

export const metadata: Metadata = { title: "Add document" };

export default async function NewDocumentPage({ searchParams }: PageProps<"/documents/new">) {
  const user = await requireUser();
  if (!canEdit(user)) redirect("/documents");
  const { company } = await searchParams;
  const [users, companies] = await Promise.all([listActiveUsers(), listCompanies()]);
  if (companies.length === 0) redirect("/companies/new");

  return (
    <>
      <PageHeader title="Add document" description="Record a compliance certificate and attach the scanned copy." />
      <Card className="max-w-3xl p-5">
        <ActionForm action={createDocumentAction} className="space-y-5">
          <DocumentFields users={users} companies={companies} defaultCompanyId={typeof company === "string" ? company : undefined} />
          <Field label="File (optional)" htmlFor="file" hint={`PDF, PNG, JPG, DOCX or XLSX, up to ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB. Stored privately.`}>
            <Input id="file" name="file" type="file" accept={ACCEPT_ATTRIBUTE} className="py-1.5" />
          </Field>
          <div className="flex gap-2">
            <SubmitButton pendingText="Saving…">Save document</SubmitButton>
            <ButtonLink href="/documents" variant="secondary">Cancel</ButtonLink>
          </div>
        </ActionForm>
      </Card>
    </>
  );
}
