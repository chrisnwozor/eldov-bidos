import type { Metadata } from "next";
import { count } from "drizzle-orm";
import { redirect } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { AuthCard } from "@/components/auth-card";
import { Field, Input } from "@/components/ui";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth/dal";
import { loginAction } from "../auth-actions";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getCurrentUser()) redirect("/");
  const [{ total }] = await getDb().select({ total: count() }).from(schema.users);
  if (total === 0) redirect("/setup");
  const { next } = await searchParams;

  return (
    <AuthCard title="Sign in" description="Use the account your administrator created for you.">
      <ActionForm action={loginAction} className="space-y-4">
        <input type="hidden" name="next" value={typeof next === "string" ? next : "/"} />
        <Field label="Email" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required autoFocus />
        </Field>
        <Field label="Password" htmlFor="password">
          <Input id="password" name="password" type="password" autoComplete="current-password" required />
        </Field>
        <SubmitButton className="w-full" pendingText="Signing in…">
          Sign in
        </SubmitButton>
      </ActionForm>
    </AuthCard>
  );
}
