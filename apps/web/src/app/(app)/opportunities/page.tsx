import type { Metadata } from "next";
import Link from "next/link";
import { DeadlineText, STAGE_LABELS, StageBadge } from "@/components/status";
import { Button, ButtonLink, Card, EmptyState, Notice, PageHeader, Select, Table, Td, Th } from "@/components/ui";
import { opportunityStage, type OpportunityStage } from "@/db/schema";
import { canEdit, requireUser } from "@/lib/auth/dal";
import { formatDateTime } from "@/lib/dates";
import { formatNaira } from "@/lib/money";
import { listCompanies, listOpportunities, OPEN_STAGES } from "@/lib/queries";

export const metadata: Metadata = { title: "Bids & tenders" };

function Docs({ ready, total }: { ready: number; total: number }) {
  if (total === 0) return <span className="text-xs text-slate-500">None listed</span>;
  return <span className={`text-sm ${ready < total ? "text-amber-700" : "text-emerald-700"}`}>{ready}/{total} ready</span>;
}

export default async function OpportunitiesPage({ searchParams }: PageProps<"/opportunities">) {
  const user = await requireUser();
  const params = await searchParams;
  const view = typeof params.view === "string" ? params.view : "open";
  const companyId = typeof params.company === "string" && /^[0-9a-f-]{36}$/i.test(params.company) ? params.company : "";
  const [all, companies] = await Promise.all([listOpportunities(), listCompanies()]);
  const rows = all.filter(
    (o) =>
      (companyId === "" || o.companyId === companyId) &&
      (view === "open" ? OPEN_STAGES.includes(o.stage) : view === "all" ? true : o.stage === view),
  );
  const value = (o: (typeof rows)[number]) => o.bidPriceKobo ?? o.estimatedValueKobo;

  return (
    <>
      {params.deleted ? <div className="mb-4"><Notice tone="success">Bid deleted.</Notice></div> : null}
      <PageHeader
        title="Bids & tenders"
        description="Every tender from advert to award, across all your companies."
        actions={canEdit(user) ? <ButtonLink href={companyId ? `/opportunities/new?company=${companyId}` : "/opportunities/new"}>New bid</ButtonLink> : null}
      />
      <Card>
        <form className="flex flex-wrap items-end gap-3 border-b border-slate-200 p-3">
          <div>
            <label htmlFor="view" className="sr-only">Show</label>
            <Select id="view" name="view" defaultValue={view}>
              <option value="open">Open bids</option>
              <option value="all">All bids</option>
              {opportunityStage.enumValues.map((s: OpportunityStage) => (
                <option key={s} value={s}>{STAGE_LABELS[s]}</option>
              ))}
            </Select>
          </div>
          {companies.length > 1 ? (
            <div>
              <label htmlFor="company" className="sr-only">Company</label>
              <Select id="company" name="company" defaultValue={companyId}>
                <option value="">All companies</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
          ) : null}
          <Button type="submit" variant="secondary">Show</Button>
        </form>
        {rows.length === 0 ? (
          <EmptyState
            title={all.length === 0 ? "No bids yet" : "Nothing here"}
            description={all.length === 0 ? "Add a tender you're preparing for to track its deadline, documents, pricing and submission." : "Try another view."}
            action={all.length === 0 && canEdit(user) ? <ButtonLink href="/opportunities/new">New bid</ButtonLink> : undefined}
          />
        ) : (
          <>
            <ul className="divide-y divide-slate-100 md:hidden">
              {rows.map((o) => (
                <li key={o.id} className="p-4">
                  <Link href={`/opportunities/${o.id}`} className="font-medium text-slate-900 hover:underline">{o.title}</Link>
                  <p className="text-xs text-slate-500">{o.companyName} → {o.buyer}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <StageBadge stage={o.stage} />
                    <Docs ready={o.requirementsReady} total={o.requirementsTotal} />
                    <span>{formatDateTime(o.submissionDeadline)}</span>
                    <DeadlineText daysLeft={o.daysLeft} closed={!OPEN_STAGES.includes(o.stage)} />
                  </div>
                </li>
              ))}
            </ul>
            <div className="hidden md:block">
              <Table>
                <thead>
                  <tr>
                    <Th>Tender</Th>
                    <Th>Company</Th>
                    <Th>Deadline</Th>
                    <Th>Stage</Th>
                    <Th>Documents</Th>
                    <Th>Tasks</Th>
                    <Th className="text-right">Value</Th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50">
                      <Td>
                        <Link href={`/opportunities/${o.id}`} className="font-medium text-slate-900 hover:underline">{o.title}</Link>
                        <div className="text-xs text-slate-500">{o.buyer}{o.referenceNumber ? ` · ${o.referenceNumber}` : ""}</div>
                      </Td>
                      <Td className="text-sm">{o.companyName}</Td>
                      <Td>
                        <div className="whitespace-nowrap">{formatDateTime(o.submissionDeadline)}</div>
                        <DeadlineText daysLeft={o.daysLeft} closed={!OPEN_STAGES.includes(o.stage)} />
                      </Td>
                      <Td><StageBadge stage={o.stage} /></Td>
                      <Td><Docs ready={o.requirementsReady} total={o.requirementsTotal} /></Td>
                      <Td>{o.openTasks}</Td>
                      <Td className="whitespace-nowrap text-right tabular-nums">{formatNaira(value(o))}</Td>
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
