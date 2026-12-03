import type { Metadata } from "next";
import { and, desc, eq, isNull } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { ActionForm, ConfirmSubmitButton, SubmitButton } from "@/components/action-form";
import { DocumentFields } from "@/components/document-fields";
import { DaysLeft, DocumentStatusBadge, StageBadge } from "@/components/status";
import { Card, CardHeader, EmptyState, Field, Input, Notice, PageHeader, Table, Td, Th } from "@/components/ui";
import { getDb, schema } from "@/db";
import { canEdit, requireUser } from "@/lib/auth/dal";
import { getDocumentStatus } from "@/lib/compliance";
import { formatDate, formatDateTime, todayIn } from "@/lib/dates";
import { listActiveUsers, listCompanies } from "@/lib/queries";
import { ACCEPT_ATTRIBUTE } from "@/lib/storage";
import { archiveDocumentAction, updateDocumentAction, uploadDocumentFileAction } from "../actions";

export const metadata: Metadata = { title: "Document" };

function formatSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default async function DocumentPage({ params, searchParams }: PageProps<"/documents/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const { saved } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const db = getDb();
  const [doc] = await db
    .select()
    .from(schema.complianceDocuments)
    .where(and(eq(schema.complianceDocuments.id, id), isNull(schema.complianceDocuments.archivedAt)))
    .limit(1);
  if (!doc) notFound();

  const [files, usedBy, users] = await Promise.all([
    db
      .select({
        id: schema.documentFiles.id,
        originalName: schema.documentFiles.originalName,
        sizeBytes: schema.documentFiles.sizeBytes,
        isCurrent: schema.documentFiles.isCurrent,
        uploadedAt: schema.documentFiles.uploadedAt,
        uploader: schema.users.name,
      })
      .from(schema.documentFiles)
      .leftJoin(schema.users, eq(schema.users.id, schema.documentFiles.uploadedById))
      .where(eq(schema.documentFiles.documentId, id))
      .orderBy(desc(schema.documentFiles.uploadedAt)),
    db
      .select({ id: schema.opportunities.id, title: schema.opportunities.title, stage: schema.opportunities.stage })
      .from(schema.opportunityRequirements)
      .innerJoin(schema.opportunities, eq(schema.opportunities.id, schema.opportunityRequirements.opportunityId))
      .where(eq(schema.opportunityRequirements.documentId, id)),
    listActiveUsers(),
  ]);
  const companies = await listCompanies();
  const companyName = companies.find((c) => c.id === doc.companyId)?.name ?? "—";

  const { status, daysLeft } = getDocumentStatus(doc.expiryDate, todayIn());
  const current = files.find((f) => f.isCurrent);
  const editable = canEdit(user);

  return (
    <>
      <div className="mb-2 text-sm"><Link href="/documents" className="text-slate-500 hover:underline">← Compliance vault</Link></div>
      {saved ? <div className="mb-4"><Notice tone="success">Document saved.</Notice></div> : null}
      <PageHeader title={doc.title} description={`${companyName} · ${doc.docType} · ${doc.category}`} actions={<DocumentStatusBadge status={status} />} />

      {status === "expired" ? (
        <div className="mb-4"><Notice tone="error">This document has expired. Bids that need it can&apos;t be submitted until it&apos;s renewed. Upload the new certificate and update the expiry date.</Notice></div>
      ) : status === "expiring" ? (
        <div className="mb-4"><Notice tone="info">This document expires soon ({formatDate(doc.expiryDate)}). Start the renewal now.</Notice></div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Details" />
            {editable ? (
              <ActionForm action={updateDocumentAction} className="space-y-4 p-4">
                <input type="hidden" name="id" value={doc.id} />
                <DocumentFields doc={doc} users={users} companies={companies} />
                <SubmitButton>Save changes</SubmitButton>
              </ActionForm>
            ) : (
              <dl className="grid gap-3 p-4 text-sm sm:grid-cols-2">
                <div><dt className="text-slate-500">Reference</dt><dd>{doc.referenceNumber ?? "—"}</dd></div>
                <div><dt className="text-slate-500">Issued by</dt><dd>{doc.issuingAuthority ?? "—"}</dd></div>
                <div><dt className="text-slate-500">Issue date</dt><dd>{formatDate(doc.issueDate)}</dd></div>
                <div><dt className="text-slate-500">Expiry date</dt><dd>{formatDate(doc.expiryDate)}</dd></div>
                <div className="sm:col-span-2"><dt className="text-slate-500">Notes</dt><dd className="whitespace-pre-wrap">{doc.notes ?? "—"}</dd></div>
              </dl>
            )}
          </Card>

          <Card>
            <CardHeader title="Files" description="Older versions are kept for the record." />
            {files.length === 0 ? (
              <EmptyState title="No file attached" description="Upload the scanned certificate so it's ready for bids." />
            ) : (
              <Table>
                <thead><tr><Th>File</Th><Th>Uploaded</Th><Th>Size</Th><Th className="w-24"><span className="sr-only">Download</span></Th></tr></thead>
                <tbody>
                  {files.map((f) => (
                    <tr key={f.id}>
                      <Td>
                        <span className="font-medium text-slate-900">{f.originalName}</span>
                        {f.isCurrent ? <span className="ml-2 text-xs text-emerald-700">Current</span> : <span className="ml-2 text-xs text-slate-500">Previous</span>}
                      </Td>
                      <Td className="text-xs">{formatDateTime(f.uploadedAt)}{f.uploader ? ` · ${f.uploader}` : ""}</Td>
                      <Td className="text-xs">{formatSize(f.sizeBytes)}</Td>
                      <Td>
                        <a href={`/api/files/${f.id}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-xs font-medium text-navy-700 hover:underline">
                          <Download className="size-3.5" aria-hidden /> Open
                        </a>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
            {editable ? (
              <ActionForm action={uploadDocumentFileAction} resetOnSuccess className="border-t border-slate-200 p-4">
                <input type="hidden" name="id" value={doc.id} />
                <div className="flex flex-wrap items-end gap-3">
                  <Field label={current ? "Upload a new version" : "Upload file"} htmlFor="file" className="min-w-60 flex-1">
                    <Input id="file" name="file" type="file" accept={ACCEPT_ATTRIBUTE} required className="py-1.5" />
                  </Field>
                  <SubmitButton variant="secondary" pendingText="Uploading…">Upload</SubmitButton>
                </div>
              </ActionForm>
            ) : null}
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          <Card className="p-4">
            <p className="text-xs font-medium text-slate-500">Expiry</p>
            <p className="mt-1 text-lg font-semibold text-slate-900">{formatDate(doc.expiryDate)}</p>
            <DaysLeft status={status} daysLeft={daysLeft} />
          </Card>

          <Card>
            <CardHeader title="Used by bids" />
            {usedBy.length === 0 ? (
              <p className="px-4 py-3 text-sm text-slate-500">Not linked to any bid yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {usedBy.map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm">
                    <Link href={`/opportunities/${o.id}`} className="text-slate-900 hover:underline">{o.title}</Link>
                    <StageBadge stage={o.stage} />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {user.role === "admin" ? (
            <Card className="p-4">
              <p className="text-sm font-medium text-slate-900">Archive document</p>
              <p className="mt-1 text-xs text-slate-500">Hides it from the vault and stops alerts. Files and history are kept.</p>
              <form action={archiveDocumentAction} className="mt-3">
                <input type="hidden" name="id" value={doc.id} />
                <ConfirmSubmitButton message="Archive this document? It will stop appearing in the vault and alerts.">Archive</ConfirmSubmitButton>
              </form>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
