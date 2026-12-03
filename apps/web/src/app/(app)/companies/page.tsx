import type { Metadata } from "next";
import Link from "next/link";
import { Badge, ButtonLink, Card, EmptyState, Notice, PageHeader } from "@/components/ui";
import { canEdit, requireUser } from "@/lib/auth/dal";
import { companyHealth } from "@/lib/queries";

export const metadata: Metadata = { title: "Companies" };

export default async function CompaniesPage({ searchParams }: PageProps<"/companies">) {
  const user = await requireUser();
  const params = await searchParams;
  const companies = await companyHealth();

  return (
    <>
      {params.archived ? <div className="mb-4"><Notice tone="success">Company archived.</Notice></div> : null}
      <PageHeader
        title="Companies"
        description="Each company you bid through has its own compliance documents and bids."
        actions={canEdit(user) ? <ButtonLink href="/companies/new">Add company</ButtonLink> : null}
      />
      {companies.length === 0 ? (
        <Card>
          <EmptyState
            title="No companies yet"
            description="Add the companies you bid through. Each one gets its own compliance vault."
            action={canEdit(user) ? <ButtonLink href="/companies/new">Add company</ButtonLink> : undefined}
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {companies.map((c) => {
            const ready = c.expired === 0 && c.missingStandard.length === 0;
            return (
              <Link key={c.id} href={`/companies/${c.id}`} className="rounded-lg border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{c.name}</p>
                    <p className="text-xs text-slate-500">{c.rcNumber ?? "No RC number"}</p>
                  </div>
                  {ready ? <Badge tone="green">Bid-ready</Badge> : <Badge tone={c.expired > 0 ? "red" : "amber"}>Needs attention</Badge>}
                </div>
                <dl className="mt-4 grid grid-cols-4 gap-2 text-center">
                  <div><dt className="text-[11px] text-slate-500">Documents</dt><dd className="text-lg font-semibold text-slate-900">{c.documents}</dd></div>
                  <div><dt className="text-[11px] text-slate-500">Expired</dt><dd className={`text-lg font-semibold ${c.expired ? "text-red-700" : "text-slate-900"}`}>{c.expired}</dd></div>
                  <div><dt className="text-[11px] text-slate-500">Expiring</dt><dd className={`text-lg font-semibold ${c.expiring ? "text-amber-700" : "text-slate-900"}`}>{c.expiring}</dd></div>
                  <div><dt className="text-[11px] text-slate-500">Open bids</dt><dd className="text-lg font-semibold text-slate-900">{c.openBids}</dd></div>
                </dl>
                {c.missingStandard.length > 0 ? (
                  <p className="mt-3 text-xs text-slate-600">
                    <span className="font-medium text-amber-800">Missing or expired:</span> {c.missingStandard.join(", ")}
                  </p>
                ) : null}
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
