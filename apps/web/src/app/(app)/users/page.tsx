import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Badge, Card, CardHeader, Field, Input, PageHeader, Select } from "@/components/ui";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth/dal";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/password";
import { formatDateTime } from "@/lib/dates";
import { createUserAction, resetPasswordAction, updateUserAction } from "./actions";

export const metadata: Metadata = { title: "Users" };

const ROLE_HELP = "Admin: everything incl. users & settings · Member: add and edit documents and bids · Viewer: read-only";

export default async function UsersPage() {
  const me = await requireRole(["admin"]);
  const users = await getDb().select().from(schema.users).orderBy(asc(schema.users.name));

  return (
    <>
      <PageHeader title="Users" description={ROLE_HELP} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {users.map((u) => (
            <Card key={u.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {u.name} {u.id === me.id ? <span className="text-xs font-normal text-slate-500">(you)</span> : null}
                  </p>
                  <p className="text-xs text-slate-500">{u.email} · last sign-in {formatDateTime(u.lastLoginAt)}</p>
                </div>
                <div className="flex gap-1.5">
                  <Badge tone={u.role === "admin" ? "navy" : "gray"}>{u.role}</Badge>
                  {!u.isActive ? <Badge tone="red">Deactivated</Badge> : null}
                  {u.mustChangePassword ? <Badge tone="amber">Must change password</Badge> : null}
                </div>
              </div>
              <div className="mt-3 grid gap-3 border-t border-slate-100 pt-3 md:grid-cols-2">
                <ActionForm action={updateUserAction} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="id" value={u.id} />
                  <Field label="Role" htmlFor={`role-${u.id}`}>
                    <Select id={`role-${u.id}`} name="role" defaultValue={u.role} className="w-32">
                      <option value="admin">Admin</option>
                      <option value="member">Member</option>
                      <option value="viewer">Viewer</option>
                    </Select>
                  </Field>
                  <label className="flex h-9 items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" name="isActive" defaultChecked={u.isActive} className="size-4 rounded border-slate-300" /> Active
                  </label>
                  <SubmitButton variant="secondary">Save</SubmitButton>
                </ActionForm>
                <ActionForm action={resetPasswordAction} resetOnSuccess className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="id" value={u.id} />
                  <Field label="Reset password" htmlFor={`pw-${u.id}`} className="flex-1">
                    <Input id={`pw-${u.id}`} name="password" type="text" autoComplete="off" minLength={MIN_PASSWORD_LENGTH} placeholder="New temporary password" required />
                  </Field>
                  <SubmitButton variant="secondary">Reset</SubmitButton>
                </ActionForm>
              </div>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader title="Add a user" description="Share the temporary password with them privately." />
          <ActionForm action={createUserAction} resetOnSuccess className="space-y-4 p-4">
            <Field label="Name" htmlFor="name"><Input id="name" name="name" required /></Field>
            <Field label="Email" htmlFor="email"><Input id="email" name="email" type="email" required /></Field>
            <Field label="Role" htmlFor="role">
              <Select id="role" name="role" defaultValue="member">
                <option value="member">Member</option>
                <option value="viewer">Viewer</option>
                <option value="admin">Admin</option>
              </Select>
            </Field>
            <Field label="Temporary password" htmlFor="password" hint={`At least ${MIN_PASSWORD_LENGTH} characters. They must change it on first sign-in.`}>
              <Input id="password" name="password" type="text" autoComplete="off" minLength={MIN_PASSWORD_LENGTH} required />
            </Field>
            <SubmitButton>Add user</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
