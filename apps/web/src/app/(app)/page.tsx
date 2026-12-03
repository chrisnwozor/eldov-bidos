import type { Metadata } from "next";
import Link from "next/link";
import { DaysLeft, DeadlineText, DocumentStatusBadge, StageBadge } from "@/components/status";
import { ButtonLink, Card, CardHeader, EmptyState, Notice, PageHeader, Table, Td, Th } from "@/components/ui";
import { canEdit, requireUser } from "@/lib/auth/dal";
import { formatDate, formatDateTime } from "@/lib/dates";
import { listDocuments, listOpportunities, OPEN_STAGES, recentActivity } from "@/lib/queries";

export const metadata: Metadata = { title: "Dashboard" };

function Metric({ label, value, tone, href }: { label: string; value: number; tone: "red" | "amber" | "green" | "navy"; href: string }) {
  const colors = {
    red: "text-red-700",
    amber: "text-amber-700",
    green: "text-emerald-700",
    navy: "text-navy-900",
  }[tone];
  return (
    <Link href={href} className="rounded-lg border border-slate-200 bg-white px-4 py-3 transition-colors hover:border-slate-300">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${colors}`}>{value}</p>
    </Link>
  );
}

export default async function DashboardPage({ searchParams }: PageProps<"/">) {
  const user = await requireUser();
  const params = await searchParams;
  const [documents, opportunities, activity] = await Promise.all([listDocuments(), listOpportunities(), recentActivity(8)]);

  const expired = documents.filter((d) => d.status === "expired");
  const expiring = documents.filter((d) => d.status === "expiring");
  const attention = [...expired, ...expiring];
  const open = opportunities.filter((o) => OPEN_STAGES.includes(o.stage));
  const upcoming = open
    .filter((o) => o.daysLeft !== null && o.daysLeft >= 0)
    .sort((a, b) => (a.daysLeft ?? 0) - (b.daysLeft ?? 0))
    .slice(0, 6);
  const dueThisWeek = open.filter((o) => o.daysLeft !== null && o.daysLeft >= 0 && o.daysLeft <= 7).length;

  return (
    <>
      {params.denied ? <div className="mb-4"><Notice tone="error">You don&apos;t have access to that page.</Notice></div> : null}
      {params.password === "changed" ? <div className="mb-4"><Notice tone="success">Your password was changed.</Notice></div> : null}

      <PageHeader
        title={`Welcome, ${user.name.split(" ")[0]}`}
        description="What needs attention today."
        actions={
          canEdit(user) ? (
            <>
              <ButtonLink href="/documents/new" variant="secondary">Add document</ButtonLink>
              <ButtonLink href="/opportunities/new">New bid</ButtonLink>
            </>
          ) : null
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="Expired documents" value={expired.length} tone="red" href="/documents?status=expired" />
        <Metric label="Expiring in 30 days" value={expiring.length} tone="amber" href="/documents?status=expiring" />
        <Metric label="Open bids" value={open.length} tone="navy" href="/opportunities" />
        <Metric label="Bids closing this week" value={dueThisWeek} tone={dueThisWeek > 0 ? "amber" : "green"} href="/opportunities" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Documents needing attention" description="Expired or expiring within 30 days" action={<Link href="/documents" className="text-xs font-medium text-navy-700 hover:underline">View vault</Link>} />
          {attention.length === 0 ? (
            <EmptyState title="All documents are in date" description="Nothing expires in the next 30 days." />
          ) : (
            <Table compact>
              <thead>
                <tr><Th>Document</Th><Th>Expiry</Th><Th>Status</Th></tr>
              </thead>
              <tbody>
                {attention.slice(0, 8).map((d) => (
                  <tr key={d.id}>
                    <Td>
                      <Link href={`/documents/${d.id}`} className="font-medium text-slate-900 hover:underline">{d.title}</Link>
                      <div className="text-xs text-slate-500">{d.docType}</div>
                    </Td>
                    <Td>
                      <div>{formatDate(d.expiryDate)}</div>
                      <DaysLeft status={d.status} daysLeft={d.daysLeft} />
                    </Td>
                    <Td><DocumentStatusBadge status={d.status} /></Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        <Card>
          <CardHeader title="Upcoming bid deadlines" description="Open bids, soonest first" action={<Link href="/opportunities" className="text-xs font-medium text-navy-700 hover:underline">All bids</Link>} />
          {upcoming.length === 0 ? (
            <EmptyState title="No upcoming deadlines" description="Add a bid to start tracking its deadline." />
          ) : (
            <Table compact>
              <thead>
                <tr><Th>Bid</Th><Th>Deadline</Th><Th>Documents</Th></tr>
              </thead>
              <tbody>
                {upcoming.map((o) => (
                  <tr key={o.id}>
                    <Td>
                      <Link href={`/opportunities/${o.id}`} className="font-medium text-slate-900 hover:underline">{o.title}</Link>
                      <div className="mt-0.5 text-xs text-slate-500">{o.buyer}</div>
                      <div className="mt-1"><StageBadge stage={o.stage} /></div>
                    </Td>
                    <Td>
                      <div className="whitespace-nowrap">{formatDateTime(o.submissionDeadline)}</div>
                      <DeadlineText daysLeft={o.daysLeft} closed={false} />
                    </Td>
                    <Td>
                      <span className={o.requirementsReady < o.requirementsTotal ? "text-amber-700" : "text-emerald-700"}>
                        {o.requirementsReady}/{o.requirementsTotal} ready
                      </span>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Recent activity" action={<Link href="/activity" className="text-xs font-medium text-navy-700 hover:underline">View all</Link>} />
        {activity.length === 0 ? (
          <EmptyState title="No activity yet" />
        ) : (
          <ul className="divide-y divide-slate-100">
            {activity.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                <span className="text-slate-700">{a.summary}</span>
                <span className="text-xs text-slate-500">{formatDateTime(a.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
