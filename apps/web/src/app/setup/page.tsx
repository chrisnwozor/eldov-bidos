import type { Metadata } from "next";
import { count } from "drizzle-orm";
import { redirect } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { AuthCard } from "@/components/auth-card";
import { Field, Input } from "@/components/ui";
import { getDb, schema } from "@/db";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/password";
import { setupAction } from "../auth-actions";

export const metadata: Metadata = { title: "Set up" };

// First-run page: creates the first administrator. Disappears once a user exists.
export default async function SetupPage() {
  const [{ total }] = await getDb().select({ total: count() }).from(schema.users);
  if (total > 0) redirect("/login");

  return (
    <AuthCard title="Set up BidOS" description="Create the first administrator account.">
      <ActionForm action={setupAction} className="space-y-4">
        <Field label="Organisation name" htmlFor="orgName">
          <Input id="orgName" name="orgName" defaultValue="Eldov" required />
        </Field>
        <Field label="Your name" htmlFor="name">
          <Input id="name" name="name" autoComplete="name" required />
        </Field>
        <Field label="Email" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Password" htmlFor="password" hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}>
          <Input id="password" name="password" type="password" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} required />
        </Field>
        <SubmitButton className="w-full" pendingText="Creating…">
          Create administrator
        </SubmitButton>
      </ActionForm>
    </AuthCard>
  );
}
