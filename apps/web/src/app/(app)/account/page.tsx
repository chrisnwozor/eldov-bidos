import type { Metadata } from "next";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Card, CardHeader, Field, Input, Notice, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth/dal";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/password";
import { changePasswordAction } from "../../auth-actions";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await requireUser({ allowPasswordChange: true });
  return (
    <>
      <PageHeader title="Your account" description={`${user.name} · ${user.email} · ${user.role}`} />
      {user.mustChangePassword ? (
        <div className="mb-4 max-w-lg"><Notice tone="info">Please choose your own password before continuing.</Notice></div>
      ) : null}
      <Card className="max-w-lg">
        <CardHeader title="Change password" description="This signs you out on other devices." />
        <ActionForm action={changePasswordAction} className="space-y-4 p-4">
          <Field label="Current password" htmlFor="current">
            <Input id="current" name="current" type="password" autoComplete="current-password" required />
          </Field>
          <Field label="New password" htmlFor="password" hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}>
            <Input id="password" name="password" type="password" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} required />
          </Field>
          <Field label="Confirm new password" htmlFor="confirm">
            <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
          </Field>
          <SubmitButton>Change password</SubmitButton>
        </ActionForm>
      </Card>
    </>
  );
}
