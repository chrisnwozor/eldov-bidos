import type { Metadata } from "next";
import Link from "next/link";
import { Paperclip } from "lucide-react";
import { DaysLeft, DocumentStatusBadge } from "@/components/status";
import { Button, ButtonLink, Card, EmptyState, Input, Notice, PageHeader, Select, Table, Td, Th } from "@/components/ui";
import { canEdit, requireUser } from "@/lib/auth/dal";
import { DOCUMENT_CATEGORIES, STATUS_LABELS, type DocumentStatus } from "@/lib/compliance";
import { formatDate } from "@/lib/dates";
import { listDocuments } from "@/lib/queries";

export const metadata: Metadata = { title: "Compliance vault" };

const STATUSES = Object.keys(STATUS_LABELS) as DocumentStatus[];

export default async function DocumentsPage({ searchParams }: PageProps<"/documents">) {
  const user = await requireUser();
  const params = await searchParams;
  const status = typeof params.status === "string" && STATUSES.includes(params.status as DocumentStatus) ? (params.status as DocumentStatus) : "";
  const category = typeof params.category === "string" ? params.category : "";
  const q = typeof params.q === "string" ? params.q.trim().toLowerCase() : "";

  const all = await listDocuments();
  const docs = all.filter(
    (d) =>
      (!status || d.status === status) &&
      (!category || d.category === category) &&
      (!q || `${d.title} ${d.docType} ${d.referenceNumber ?? ""} ${d.issuingAuthority ?? ""}`.toLowerCase().includes(q)),
  );
  const counts = (s: DocumentStatus) => all.filter((d) => d.status === s).length;

  return (
    <>
      {params.archived ? <div className="mb-4"><Notice tone="success">Document archived.</Notice></div> : null}
      <PageHeader
        title="Compliance vault"
        description={`${all.length} documents · ${counts("expired")} expired · ${counts("expiring")} expiring soon`}
        actions={canEdit(user) ? <ButtonLink href="/documents/new">Add document</ButtonLink> : null}
      />

      <Card>
        <form className="flex flex-wrap items-end gap-3 border-b border-slate-200 p-3" role="search">
          <div className="min-w-48 flex-1">
            <label htmlFor="q" className="sr-only">Search</label>
            <Input id="q" name="q" defaultValue={q} placeholder="Search title, type or number…" />
          </div>
          <div>
            <label htmlFor="status" className="sr-only">Status</label>
            <Select id="status" name="status" defaultValue={status}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{STATUS_LABELS[s]}</option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="category" className="sr-only">Category</label>
            <Select id="category" name="category" defaultValue={category}>
              <option value="">All categories</option>
              {DOCUMENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </div>
          <Button type="submit" variant="secondary">Filter</Button>
          {status || category || q ? <Link href="/documents" className="text-sm text-slate-600 hover:underline">Clear</Link> : null}
        </form>

        {docs.length === 0 ? (
          <EmptyState
            title={all.length === 0 ? "No documents yet" : "No documents match"}
            description={all.length === 0 ? "Add your CAC, tax clearance, PENCOM and other certificates to start tracking expiry dates." : "Try a different filter."}
            action={all.length === 0 && canEdit(user) ? <ButtonLink href="/documents/new">Add document</ButtonLink> : undefined}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Document</Th>
                <Th>Reference</Th>
                <Th>Expiry</Th>
                <Th>Status</Th>
                <Th>Responsible</Th>
              </tr>
            </thead>
            <tbody>
              {docs.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50">
                  <Td>
                    <Link href={`/documents/${d.id}`} className="font-medium text-slate-900 hover:underline">{d.title}</Link>
                    <div className="flex items-center gap-1 text-xs text-slate-500">
                      {d.category}
                      {d.hasFile ? <Paperclip className="size-3" aria-label="File attached" /> : <span className="text-amber-700">· no file</span>}
                    </div>
                  </Td>
                  <Td className="text-xs">{d.referenceNumber ?? "—"}</Td>
                  <Td>
                    <div className="whitespace-nowrap">{formatDate(d.expiryDate)}</div>
                    <DaysLeft status={d.status} daysLeft={d.daysLeft} />
                  </Td>
                  <Td><DocumentStatusBadge status={d.status} /></Td>
                  <Td className="text-xs">{d.ownerName ?? "—"}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
