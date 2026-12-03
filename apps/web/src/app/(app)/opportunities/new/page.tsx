import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { OpportunityFields } from "@/components/opportunity-fields";
import { ButtonLink, Card, PageHeader } from "@/components/ui";
import { canEdit, requireUser } from "@/lib/auth/dal";
import { listActiveUsers, listCompanies } from "@/lib/queries";
import { createOpportunityAction } from "../actions";

export const metadata: Metadata = { title: "New bid" };

export default async function NewOpportunityPage({ searchParams }: PageProps<"/opportunities/new">) {
  const user = await requireUser();
  if (!canEdit(user)) redirect("/opportunities");
  const { company } = await searchParams;
  const [users, companies] = await Promise.all([listActiveUsers(), listCompanies()]);
  if (companies.length === 0) redirect("/companies/new");

  return (
    <>
      <PageHeader title="New bid" description="Record a tender you plan to bid for." />
      <Card className="max-w-3xl p-5">
        <ActionForm action={createOpportunityAction} className="space-y-5">
          <OpportunityFields users={users} companies={companies} defaultCompanyId={typeof company === "string" ? company : undefined} />
          <label className="flex items-start gap-2 text-sm text-slate-700">
            <input type="checkbox" name="addStandard" defaultChecked className="mt-0.5 size-4 rounded border-slate-300" />
            <span>
              Add the standard eligibility documents (CAC, tax clearance, PENCOM, ITF, NSITF, BPP IRR, audited accounts, sworn affidavit)
              and link them to the company&apos;s vault automatically.
            </span>
          </label>
          <div className="flex gap-2">
            <SubmitButton pendingText="Saving…">Save bid</SubmitButton>
            <ButtonLink href="/opportunities" variant="secondary">Cancel</ButtonLink>
          </div>
        </ActionForm>
      </Card>
    </>
  );
}
