import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { CompanyFields } from "@/components/company-fields";
import { ButtonLink, Card, PageHeader } from "@/components/ui";
import { canEdit, requireUser } from "@/lib/auth/dal";
import { createCompanyAction } from "../actions";

export const metadata: Metadata = { title: "Add company" };

export default async function NewCompanyPage() {
  const user = await requireUser();
  if (!canEdit(user)) redirect("/companies");
  return (
    <>
      <PageHeader title="Add company" description="A company you bid through." />
      <Card className="max-w-3xl p-5">
        <ActionForm action={createCompanyAction} className="space-y-5">
          <CompanyFields />
          <div className="flex gap-2">
            <SubmitButton>Save company</SubmitButton>
            <ButtonLink href="/companies" variant="secondary">Cancel</ButtonLink>
          </div>
        </ActionForm>
      </Card>
    </>
  );
}
