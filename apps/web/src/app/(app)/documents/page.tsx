import type { Metadata } from "next";
import Link from "next/link";
import { Paperclip } from "lucide-react";
import { DaysLeft, DocumentStatusBadge } from "@/components/status";
import { Button, ButtonLink, Card, EmptyState, Input, Notice, PageHeader, Select, Table, Td, Th } from "@/components/ui";
import { canEdit, requireUser } from "@/lib/auth/dal";
import { DOCUMENT_CATEGORIES, STATUS_LABELS, type DocumentStatus } from "@/lib/compliance";
import { formatDate } from "@/lib/dates";
import { listCompanies, listDocuments } from "@/lib/queries";

export const metadata: Metadata = { title: "Compliance vault" };

const STATUSES = Object.keys(STATUS_LABELS) as DocumentStatus[];

export default async function DocumentsPage({ searchParams }: PageProps<"/documents">) {
  const user = await requireUser();
  const params = await searchParams;
  const status = typeof params.status === "string" && STATUSES.includes(params.status as DocumentStatus) ? (params.status as DocumentStatus) : "";
  const category = typeof params.category === "string" ? params.category : "";
  const company = typeof params.company === "string" ? params.company : "";
  const q = typeof params.q === "string" ? params.q.trim().toLowerCase() : "";

  const [all, companies] = await Promise.all([listDocuments(), listCompanies()]);
  const docs = all.filter(
    (d) =>
      (!status || d.status === status) &&
      (!category || d.category === category) &&
      (!company || d.companyId === company) &&
      (!q || `${d.title} ${d.docType} ${d.referenceNumber ?? ""} ${d.issuingAuthority ?? ""} ${d.companyName}`.toLowerCase().includes(q)),
  );
  const counts = (s: DocumentStatus) => all.filter((d) => d.status === s).length;
  const filtered = Boolean(status || category || q || company);

  return (
    <>
      {params.archived ? <div className="mb-4"><Notice tone="success">Document archived.</Notice></div> : null}
      <PageHeader
        title="Compliance vault"
        description={`${all.length} documents across ${companies.length} compan${companies.length === 1 ? "y" : "ies"} · ${counts("expired")} expired · ${counts("expiring")} expiring soon`}
        actions={canEdit(user) ? <ButtonLink href={company ? `/documents/new?company=${company}` : "/documents/new"}>Add document</ButtonLink> : null}
      />

      <Card>
        <form className="flex flex-wrap items-end gap-2 border-b border-slate-200 p-3" role="search">
          <div className="min-w-48 flex-1">
            <label htmlFor="q" className="sr-only">Search</label>
            <Input id="q" name="q" defaultValue={q} placeholder="Search title, type, number or company…" />
          </div>
          {companies.length > 1 ? (
            <div>
              <label htmlFor="company" className="sr-only">Company</label>
              <Select id="company" name="company" defaultValue={company}>
                <option value="">All companies</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </div>
          ) : null}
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
          {filtered ? <Link href="/documents" className="px-1 text-sm text-slate-600 hover:underline">Clear</Link> : null}
        </form>

        {docs.length === 0 ? (
          <EmptyState
            title={all.length === 0 ? "No documents yet" : "No documents match"}
            description={all.length === 0 ? "Add each company's CAC, tax clearance, PENCOM and other certificates to start tracking expiry dates." : "Try a different filter."}
            action={all.length === 0 && canEdit(user) ? <ButtonLink href="/documents/new">Add document</ButtonLink> : undefined}
          />
        ) : (
          <>
            {/* Phones: one card per document */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {docs.map((d) => (
                <li key={d.id}>
                  <Link href={`/documents/${d.id}`} className="block px-4 py-3 hover:bg-slate-50">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium text-slate-900">{d.title}</p>
                      <DocumentStatusBadge status={d.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{d.companyName}{d.referenceNumber ? ` · ${d.referenceNumber}` : ""}</p>
                    <p className="mt-1 flex items-center gap-2 text-xs">
                      <span className="text-slate-700">{d.expiryDate ? `Expires ${formatDate(d.expiryDate)}` : "No expiry"}</span>
                      <DaysLeft status={d.status} daysLeft={d.daysLeft} />
                      {d.hasFile ? <Paperclip className="size-3 text-slate-400" aria-label="File attached" /> : <span className="text-amber-700">no file</span>}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
            {/* Larger screens: table */}
            <div className="hidden md:block">
              <Table>
                <thead>
                  <tr>
                    <Th>Document</Th>
                    <Th>Company</Th>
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
                      <Td className="text-xs">{d.companyName}</Td>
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
            </div>
          </>
        )}
      </Card>
    </>
  );
}
