import type { Metadata } from "next";
import Link from "next/link";
import { DeadlineText, STAGE_LABELS, StageBadge } from "@/components/status";
import { Button, ButtonLink, Card, EmptyState, Notice, PageHeader, Select, Table, Td, Th } from "@/components/ui";
import { opportunityStage, type OpportunityStage } from "@/db/schema";
import { canEdit, requireUser } from "@/lib/auth/dal";
import { formatDateTime } from "@/lib/dates";
import { formatNaira } from "@/lib/money";
import { listOpportunities, OPEN_STAGES } from "@/lib/queries";

export const metadata: Metadata = { title: "Bids & tenders" };

export default async function OpportunitiesPage({ searchParams }: PageProps<"/opportunities">) {
  const user = await requireUser();
  const params = await searchParams;
  const view = typeof params.view === "string" ? params.view : "open";
  const all = await listOpportunities();
  const rows = all.filter((o) =>
    view === "open" ? OPEN_STAGES.includes(o.stage) : view === "all" ? true : o.stage === view,
  );

  return (
    <>
      {params.deleted ? <div className="mb-4"><Notice tone="success">Bid deleted.</Notice></div> : null}
      <PageHeader
        title="Bids & tenders"
        description="Track each tender from identification to award."
        actions={canEdit(user) ? <ButtonLink href="/opportunities/new">New bid</ButtonLink> : null}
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
          <Button type="submit" variant="secondary">Show</Button>
        </form>
        {rows.length === 0 ? (
          <EmptyState
            title={all.length === 0 ? "No bids yet" : "Nothing here"}
            description={all.length === 0 ? "Add a tender you're preparing for to track its deadline and required documents." : "Try another view."}
            action={all.length === 0 && canEdit(user) ? <ButtonLink href="/opportunities/new">New bid</ButtonLink> : undefined}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Tender</Th>
                <Th>Deadline</Th>
                <Th>Stage</Th>
                <Th>Documents</Th>
                <Th>Open tasks</Th>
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
                  <Td>
                    <div className="whitespace-nowrap">{formatDateTime(o.submissionDeadline)}</div>
                    <DeadlineText daysLeft={o.daysLeft} closed={!OPEN_STAGES.includes(o.stage)} />
                  </Td>
                  <Td><StageBadge stage={o.stage} /></Td>
                  <Td>
                    {o.requirementsTotal === 0 ? (
                      <span className="text-xs text-slate-500">None listed</span>
                    ) : (
                      <span className={`text-sm ${o.requirementsReady < o.requirementsTotal ? "text-amber-700" : "text-emerald-700"}`}>
                        {o.requirementsReady}/{o.requirementsTotal} ready
                      </span>
                    )}
                  </Td>
                  <Td>{o.openTasks}</Td>
                  <Td className="whitespace-nowrap text-right tabular-nums">{formatNaira(o.estimatedValueKobo)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
