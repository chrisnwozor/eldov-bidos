import type { Metadata } from "next";
import { and, eq, isNull } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, ConfirmSubmitButton, SubmitButton } from "@/components/action-form";
import { CompanyFields } from "@/components/company-fields";
import { DaysLeft, DeadlineText, DocumentStatusBadge, StageBadge } from "@/components/status";
import { Badge, ButtonLink, Card, CardHeader, EmptyState, Notice, PageHeader } from "@/components/ui";
import { getDb, schema } from "@/db";
import { canEdit, requireUser } from "@/lib/auth/dal";
import { formatDate } from "@/lib/dates";
import { listDocuments, listOpportunities } from "@/lib/queries";
import { STANDARD_REQUIREMENTS } from "@/lib/readiness";
import { archiveCompanyAction, updateCompanyAction } from "../actions";

export const metadata: Metadata = { title: "Company" };

export default async function CompanyPage({ params, searchParams }: PageProps<"/companies/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const [company] = await getDb()
    .select()
    .from(schema.companies)
    .where(and(eq(schema.companies.id, id), isNull(schema.companies.archivedAt)))
    .limit(1);
  if (!company) notFound();

  const [docs, bids] = await Promise.all([listDocuments(undefined, id), listOpportunities(undefined, id)]);
  const editable = canEdit(user);

  // Standard eligibility checklist: does this company have an in-date copy of each?
  const checklist = STANDARD_REQUIREMENTS.map((r) => {
    const matches = docs.filter((d) => d.docType === r.docType);
    const best = matches.find((d) => d.status !== "expired") ?? matches[0];
    return { ...r, doc: best };
  });

  return (
    <>
      <div className="mb-2 text-sm"><Link href="/companies" className="text-slate-500 hover:underline">← Companies</Link></div>
      {sp.saved ? <div className="mb-4"><Notice tone="success">Company saved.</Notice></div> : null}
      {sp.error === "last" ? <div className="mb-4"><Notice tone="error">You can&apos;t archive the only company.</Notice></div> : null}
      <PageHeader
        title={company.name}
        description={[company.rcNumber, company.tin ? `TIN ${company.tin}` : null].filter(Boolean).join(" · ") || undefined}
        actions={
          editable ? (
            <>
              <ButtonLink href={`/documents/new?company=${company.id}`} variant="secondary">Add document</ButtonLink>
              <ButtonLink href={`/opportunities/new?company=${company.id}`}>New bid</ButtonLink>
            </>
          ) : null
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Eligibility checklist" description="The documents most Nigerian public tenders ask for." />
            <ul className="divide-y divide-slate-100">
              {checklist.map((c) => (
                <li key={c.docType} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900">{c.label}</p>
                    {c.doc ? (
                      <p className="text-xs text-slate-500">
                        <Link href={`/documents/${c.doc.id}`} className="hover:underline">{c.doc.title}</Link>
                        {c.doc.expiryDate ? ` · expires ${formatDate(c.doc.expiryDate)}` : ""}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-500">Not in the vault</p>
                    )}
                  </div>
                  {c.doc ? <DocumentStatusBadge status={c.doc.status} /> : <Badge tone="gray">Missing</Badge>}
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader title={`All documents (${docs.length})`} action={<Link href={`/documents?company=${company.id}`} className="text-xs font-medium text-navy-700 hover:underline">Open in vault</Link>} />
            {docs.length === 0 ? (
              <EmptyState title="No documents for this company yet" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {docs.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                    <div className="min-w-0">
                      <Link href={`/documents/${d.id}`} className="font-medium text-slate-900 hover:underline">{d.title}</Link>
                      <div><DaysLeft status={d.status} daysLeft={d.daysLeft} /></div>
                    </div>
                    <DocumentStatusBadge status={d.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title={`Bids (${bids.length})`} />
            {bids.length === 0 ? (
              <EmptyState title="No bids under this company yet" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {bids.map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                    <div className="min-w-0">
                      <Link href={`/opportunities/${o.id}`} className="font-medium text-slate-900 hover:underline">{o.title}</Link>
                      <div className="text-xs text-slate-500">{o.buyer} · <DeadlineText daysLeft={o.daysLeft} closed={!["identified", "preparing"].includes(o.stage)} /></div>
                    </div>
                    <StageBadge stage={o.stage} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader title="Company details" />
            {editable ? (
              <ActionForm action={updateCompanyAction} className="space-y-4 p-4">
                <input type="hidden" name="id" value={company.id} />
                <CompanyFields company={company} />
                <SubmitButton>Save changes</SubmitButton>
              </ActionForm>
            ) : (
              <dl className="space-y-2 p-4 text-sm">
                <div><dt className="text-slate-500">Address</dt><dd>{company.address ?? "—"}</dd></div>
                <div><dt className="text-slate-500">Phone</dt><dd>{company.contactPhone ?? "—"}</dd></div>
                <div><dt className="text-slate-500">Email</dt><dd>{company.contactEmail ?? "—"}</dd></div>
                <div><dt className="text-slate-500">Notes</dt><dd className="whitespace-pre-wrap">{company.notes ?? "—"}</dd></div>
              </dl>
            )}
          </Card>
          {user.role === "admin" ? (
            <Card className="p-4">
              <p className="text-sm font-medium text-slate-900">Archive company</p>
              <p className="mt-1 text-xs text-slate-500">Hides the company, its documents and stops their alerts. Nothing is deleted.</p>
              <form action={archiveCompanyAction} className="mt-3">
                <input type="hidden" name="id" value={company.id} />
                <ConfirmSubmitButton message="Archive this company? Its documents stop appearing in the vault and alerts.">Archive</ConfirmSubmitButton>
              </form>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
