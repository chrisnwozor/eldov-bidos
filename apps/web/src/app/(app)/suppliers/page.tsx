import type { Metadata } from "next";
import { asc, count } from "drizzle-orm";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Card, CardHeader, EmptyState, Field, Input, PageHeader } from "@/components/ui";
import { getDb, schema } from "@/db";
import { canEdit, requireUser } from "@/lib/auth/dal";
import { createSupplierAction, deleteSupplierAction, updateSupplierAction } from "./actions";

export const metadata: Metadata = { title: "Suppliers" };

function SupplierFields({ s, idPrefix }: { s?: typeof schema.suppliers.$inferSelect; idPrefix: string }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Name" htmlFor={`${idPrefix}-name`}><Input id={`${idPrefix}-name`} name="name" defaultValue={s?.name ?? ""} required maxLength={150} /></Field>
      <Field label="What they supply" htmlFor={`${idPrefix}-category`}><Input id={`${idPrefix}-category`} name="category" defaultValue={s?.category ?? ""} maxLength={100} placeholder="e.g. Laptops, solar, medical" /></Field>
      <Field label="Contact person" htmlFor={`${idPrefix}-contact`}><Input id={`${idPrefix}-contact`} name="contactName" defaultValue={s?.contactName ?? ""} maxLength={100} /></Field>
      <Field label="Phone" htmlFor={`${idPrefix}-phone`}><Input id={`${idPrefix}-phone`} name="phone" type="tel" defaultValue={s?.phone ?? ""} maxLength={40} /></Field>
      <Field label="Email" htmlFor={`${idPrefix}-email`}><Input id={`${idPrefix}-email`} name="email" type="email" defaultValue={s?.email ?? ""} /></Field>
      <Field label="Notes" htmlFor={`${idPrefix}-notes`}><Input id={`${idPrefix}-notes`} name="notes" defaultValue={s?.notes ?? ""} maxLength={1000} placeholder="Payment terms, delivery time…" /></Field>
    </div>
  );
}

export default async function SuppliersPage() {
  const user = await requireUser();
  const db = getDb();
  const [suppliers, quoteCounts] = await Promise.all([
    db.select().from(schema.suppliers).orderBy(asc(schema.suppliers.name)),
    db.select({ supplierId: schema.quotes.supplierId, n: count() }).from(schema.quotes).groupBy(schema.quotes.supplierId),
  ]);
  const editable = canEdit(user);
  const quotesFor = (id: string) => quoteCounts.find((q) => q.supplierId === id)?.n ?? 0;

  return (
    <>
      <PageHeader title="Suppliers" description="Vendors you get quotes from when pricing a bid." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-3 lg:col-span-2">
          {suppliers.length === 0 ? (
            <Card><EmptyState title="No suppliers yet" description="Add the vendors you buy from. Their quotes feed the profit margin on each bid." /></Card>
          ) : (
            suppliers.map((s) => (
              <Card key={s.id} className="p-4">
                <details>
                  <summary className="flex cursor-pointer list-none flex-wrap items-start justify-between gap-2">
                    <span className="min-w-0">
                      <span className="block font-medium text-slate-900">{s.name}</span>
                      <span className="block text-xs text-slate-500">
                        {[s.category, s.contactName, s.phone, s.email].filter(Boolean).join(" · ") || "No details"}
                      </span>
                    </span>
                    <span className="text-xs text-slate-500">{quotesFor(s.id)} quote{quotesFor(s.id) === 1 ? "" : "s"}{editable ? " · Edit" : ""}</span>
                  </summary>
                  {editable ? (
                    <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                      <ActionForm action={updateSupplierAction} className="space-y-3">
                        <input type="hidden" name="id" value={s.id} />
                        <SupplierFields s={s} idPrefix={`s-${s.id}`} />
                        <SubmitButton variant="secondary">Save</SubmitButton>
                      </ActionForm>
                      {quotesFor(s.id) === 0 ? (
                        <ActionForm action={deleteSupplierAction}>
                          <input type="hidden" name="id" value={s.id} />
                          <SubmitButton variant="danger">Delete supplier</SubmitButton>
                        </ActionForm>
                      ) : null}
                    </div>
                  ) : s.notes ? (
                    <p className="mt-3 text-sm text-slate-600">{s.notes}</p>
                  ) : null}
                </details>
              </Card>
            ))
          )}
        </div>
        {editable ? (
          <Card>
            <CardHeader title="Add a supplier" />
            <ActionForm action={createSupplierAction} resetOnSuccess className="space-y-4 p-4">
              <SupplierFields idPrefix="new" />
              <SubmitButton>Add supplier</SubmitButton>
            </ActionForm>
          </Card>
        ) : null}
      </div>
    </>
  );
}
