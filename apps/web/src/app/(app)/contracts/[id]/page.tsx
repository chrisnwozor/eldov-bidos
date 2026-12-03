import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Badge, Button, Card, CardHeader, Field, Input, Notice, PageHeader, Select, Textarea } from "@/components/ui";
import { getDb, schema } from "@/db";
import { canEdit, requireUser } from "@/lib/auth/dal";
import { daysBetween, formatDate, todayIn } from "@/lib/dates";
import { contractMoney } from "@/lib/finance";
import { formatNaira, koboToNairaInput } from "@/lib/money";
import { CONTRACT_STATUS_LABEL, CONTRACT_STATUS_TONE, GUARANTEE_LABELS, INVOICE_STATUS_LABELS } from "@/lib/procurement";
import {
  addInvoiceAction,
  addMilestoneAction,
  removeInvoiceAction,
  removeMilestoneAction,
  toggleMilestoneAction,
  updateContractAction,
  updateInvoiceStatusAction,
} from "../actions";

export const metadata: Metadata = { title: "Contract" };

export default async function ContractPage({ params, searchParams }: PageProps<"/contracts/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = getDb();
  const [row] = await db
    .select({ c: schema.contracts, opp: schema.opportunities, companyName: schema.companies.name })
    .from(schema.contracts)
    .innerJoin(schema.opportunities, eq(schema.opportunities.id, schema.contracts.opportunityId))
    .innerJoin(schema.companies, eq(schema.companies.id, schema.opportunities.companyId))
    .where(eq(schema.contracts.id, id))
    .limit(1);
  if (!row) notFound();
  const { c, opp } = row;
  const [milestoneRows, invoiceRows, guaranteeRows] = await Promise.all([
    db.select().from(schema.milestones).where(eq(schema.milestones.contractId, id)).orderBy(asc(schema.milestones.done), asc(schema.milestones.dueDate)),
    db.select().from(schema.invoices).where(eq(schema.invoices.contractId, id)).orderBy(asc(schema.invoices.issuedOn)),
    db.select().from(schema.guarantees).where(eq(schema.guarantees.opportunityId, opp.id)),
  ]);
  const today = todayIn();
  const editable = canEdit(user);
  const money = contractMoney({
    contractSum: c.contractSumKobo,
    retentionPercent: c.retentionPercent,
    mobilizationPercent: c.mobilizationPercent,
    invoices: invoiceRows.map((i) => ({ amount: i.amountKobo, paidAmount: i.paidAmountKobo, status: i.status })),
  });
  const paidPct = c.contractSumKobo > BigInt(0) ? Number((money.paid * BigInt(100)) / c.contractSumKobo) : 0;
  const doneMilestones = milestoneRows.filter((m) => m.done).length;
  const hasPerformanceBond = guaranteeRows.some((g) => g.kind === "performance_bond");

  return (
    <>
      <div className="mb-2 text-sm"><Link href="/contracts" className="text-slate-500 hover:underline">← Contracts</Link></div>
      {sp.created ? <div className="mb-4"><Notice tone="success">Contract created. Add milestones and invoices as the job progresses.</Notice></div> : null}
      <PageHeader
        title={opp.title}
        description={`${row.companyName} → ${opp.buyer}${c.contractNumber ? ` · ${c.contractNumber}` : ""}`}
        actions={<Badge tone={CONTRACT_STATUS_TONE[c.status]}>{CONTRACT_STATUS_LABEL[c.status]}</Badge>}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          ["Contract sum", formatNaira(c.contractSumKobo), ""],
          ["Invoiced", formatNaira(money.invoiced), ""],
          ["Paid", `${formatNaira(money.paid)} (${paidPct}%)`, "text-emerald-700"],
          ["Owed to you", formatNaira(money.outstanding), money.outstanding > BigInt(0) ? "text-amber-700" : ""],
          ["Retention held", formatNaira(money.retentionHeld), ""],
        ].map(([label, value, tone]) => (
          <div key={label} className="rounded-lg border border-slate-200 bg-white px-4 py-3">
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className={`mt-1 text-sm font-semibold text-slate-900 ${tone}`}>{value}</p>
          </div>
        ))}
      </div>
      <div className="mb-6 h-2 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-label="Paid so far" aria-valuenow={paidPct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full bg-emerald-600" style={{ width: `${Math.min(paidPct, 100)}%` }} />
      </div>

      {c.status === "active" && !hasPerformanceBond ? (
        <div className="mb-4"><Notice tone="info">No performance bond recorded. Most awards need one (commonly 10%) before signing; add it on the <Link href={`/opportunities/${opp.id}#guarantees`} className="underline">bid page</Link>.</Notice></div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Milestones" description={`${doneMilestones} of ${milestoneRows.length} done. You'll get reminders before due dates.`} />
            {milestoneRows.length === 0 ? (
              <p className="px-4 py-3 text-sm text-slate-500">No milestones yet, e.g. Delivery, Installation, Inspection, Handover.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {milestoneRows.map((m) => {
                  const overdue = !m.done && m.dueDate !== null && m.dueDate < today;
                  return (
                    <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm">
                      {editable ? (
                        <form action={toggleMilestoneAction}>
                          <input type="hidden" name="id" value={m.id} />
                          <input type="hidden" name="done" value={m.done ? "false" : "true"} />
                          <button type="submit" aria-label={m.done ? `Mark ${m.title} not done` : `Mark ${m.title} done`} className={`flex size-5 items-center justify-center rounded border text-xs ${m.done ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white"}`}>
                            {m.done ? "✓" : ""}
                          </button>
                        </form>
                      ) : null}
                      <span className={`min-w-40 flex-1 ${m.done ? "text-slate-500 line-through" : "text-slate-900"}`}>{m.title}</span>
                      <span className={`text-xs ${overdue ? "font-medium text-red-700" : "text-slate-500"}`}>
                        {m.done ? `Done ${formatDate(m.completedOn)}` : m.dueDate ? `${overdue ? "Overdue · " : ""}due ${formatDate(m.dueDate)}${!overdue ? ` (${daysBetween(today, m.dueDate)}d)` : ""}` : "No date"}
                      </span>
                      {editable ? (
                        <form action={removeMilestoneAction}>
                          <input type="hidden" name="id" value={m.id} />
                          <Button type="submit" variant="ghost" className="h-7 px-2 text-xs text-slate-600" aria-label={`Remove ${m.title}`}>Remove</Button>
                        </form>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
            {editable ? (
              <ActionForm action={addMilestoneAction} resetOnSuccess className="border-t border-slate-100 p-4">
                <input type="hidden" name="contractId" value={c.id} />
                <div className="grid gap-3 sm:grid-cols-[1fr_10rem_auto] sm:items-end">
                  <Field label="Milestone" htmlFor="m-title"><Input id="m-title" name="title" required maxLength={300} placeholder="e.g. Deliver 200 laptops to store" /></Field>
                  <Field label="Due" htmlFor="m-due"><Input id="m-due" name="dueDate" type="date" /></Field>
                  <SubmitButton variant="secondary">Add</SubmitButton>
                </div>
              </ActionForm>
            ) : null}
          </Card>

          <Card>
            <CardHeader title="Invoices & payments" description="Raise an invoice (or payment certificate), then track it to payment." />
            {invoiceRows.length === 0 ? (
              <p className="px-4 py-3 text-sm text-slate-500">No invoices yet.{money.mobilization ? ` Mobilisation (${c.mobilizationPercent}%) would be ${formatNaira(money.mobilization)}.` : ""}</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {invoiceRows.map((inv) => (
                  <li key={inv.id} className="px-4 py-3 text-sm">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="min-w-40 flex-1">
                        <p className="font-medium text-slate-900">{inv.invoiceNumber}{inv.description ? <span className="font-normal text-slate-600"> · {inv.description}</span> : null}</p>
                        <p className="text-xs text-slate-500">
                          Issued {formatDate(inv.issuedOn)} ({daysBetween(inv.issuedOn, inv.paidOn ?? today)} days{inv.status === "paid" ? " to pay" : " ago"})
                          {inv.status === "paid" ? ` · paid ${formatNaira(inv.paidAmountKobo)} on ${formatDate(inv.paidOn)}` : ""}
                        </p>
                      </div>
                      <span className="tabular-nums">{formatNaira(inv.amountKobo)}</span>
                      <Badge tone={inv.status === "paid" ? "green" : inv.status === "certified" ? "blue" : "amber"}>{INVOICE_STATUS_LABELS[inv.status]}</Badge>
                    </div>
                    {editable ? (
                      <details className="mt-2">
                        <summary className="cursor-pointer text-xs text-navy-700">Update</summary>
                        <ActionForm action={updateInvoiceStatusAction} className="mt-2">
                          <input type="hidden" name="id" value={inv.id} />
                          <div className="grid gap-3 sm:grid-cols-[9rem_1fr_9rem_auto] sm:items-end">
                            <Field label="Status" htmlFor={`st-${inv.id}`}>
                              <Select id={`st-${inv.id}`} name="status" defaultValue={inv.status}>
                                <option value="submitted">Submitted</option>
                                <option value="certified">Certified</option>
                                <option value="paid">Paid</option>
                              </Select>
                            </Field>
                            <Field label="Amount received (₦)" htmlFor={`pa-${inv.id}`} hint="If paid. Empty = full amount.">
                              <Input id={`pa-${inv.id}`} name="paidAmount" inputMode="decimal" defaultValue={inv.paidAmountKobo ? koboToNairaInput(inv.paidAmountKobo) : ""} />
                            </Field>
                            <Field label="Paid on" htmlFor={`po-${inv.id}`}>
                              <Input id={`po-${inv.id}`} name="paidOn" type="date" defaultValue={inv.paidOn ?? ""} />
                            </Field>
                            <SubmitButton variant="secondary">Save</SubmitButton>
                          </div>
                        </ActionForm>
                        <form action={removeInvoiceAction} className="mt-2">
                          <input type="hidden" name="id" value={inv.id} />
                          <Button type="submit" variant="ghost" className="h-7 px-2 text-xs text-red-700">Delete invoice</Button>
                        </form>
                      </details>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            {editable ? (
              <ActionForm action={addInvoiceAction} resetOnSuccess className="border-t border-slate-100 p-4">
                <input type="hidden" name="contractId" value={c.id} />
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
                  <Field label="Invoice / certificate no." htmlFor="inv-no"><Input id="inv-no" name="invoiceNumber" required maxLength={100} /></Field>
                  <Field label="For" htmlFor="inv-desc"><Input id="inv-desc" name="description" maxLength={300} placeholder="e.g. Mobilisation 15%" /></Field>
                  <Field label="Amount (₦)" htmlFor="inv-amount"><Input id="inv-amount" name="amount" inputMode="decimal" required /></Field>
                  <Field label="Date" htmlFor="inv-date"><Input id="inv-date" name="issuedOn" type="date" required defaultValue={today} /></Field>
                </div>
                <div className="mt-3"><SubmitButton variant="secondary">Add invoice</SubmitButton></div>
              </ActionForm>
            ) : null}
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader title="Contract terms" />
            {editable ? (
              <ActionForm action={updateContractAction} className="space-y-3 p-4">
                <input type="hidden" name="id" value={c.id} />
                <Field label="Contract / award number" htmlFor="contractNumber"><Input id="contractNumber" name="contractNumber" defaultValue={c.contractNumber ?? ""} maxLength={120} /></Field>
                <Field label="Contract sum (₦)" htmlFor="contractSum"><Input id="contractSum" name="contractSum" inputMode="decimal" required defaultValue={koboToNairaInput(c.contractSumKobo)} /></Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Award date" htmlFor="awardDate"><Input id="awardDate" name="awardDate" type="date" defaultValue={c.awardDate ?? ""} /></Field>
                  <Field label="Signed" htmlFor="signedDate"><Input id="signedDate" name="signedDate" type="date" defaultValue={c.signedDate ?? ""} /></Field>
                  <Field label="Start" htmlFor="startDate"><Input id="startDate" name="startDate" type="date" defaultValue={c.startDate ?? ""} /></Field>
                  <Field label="Completion" htmlFor="completionDate"><Input id="completionDate" name="completionDate" type="date" defaultValue={c.completionDate ?? ""} /></Field>
                  <Field label="Mobilisation %" htmlFor="mobilizationPercent"><Input id="mobilizationPercent" name="mobilizationPercent" inputMode="numeric" defaultValue={c.mobilizationPercent ?? ""} /></Field>
                  <Field label="Retention %" htmlFor="retentionPercent"><Input id="retentionPercent" name="retentionPercent" inputMode="numeric" defaultValue={c.retentionPercent ?? ""} /></Field>
                </div>
                <Field label="Defects liability ends" htmlFor="defectsLiabilityEnd" hint="Retention is usually released after this.">
                  <Input id="defectsLiabilityEnd" name="defectsLiabilityEnd" type="date" defaultValue={c.defectsLiabilityEnd ?? ""} />
                </Field>
                <Field label="Status" htmlFor="status">
                  <Select id="status" name="status" defaultValue={c.status}>
                    <option value="active">Active</option>
                    <option value="completed">Completed</option>
                    <option value="terminated">Terminated</option>
                  </Select>
                </Field>
                <Field label="Notes" htmlFor="notes"><Textarea id="notes" name="notes" rows={3} defaultValue={c.notes ?? ""} maxLength={5000} /></Field>
                <SubmitButton>Save terms</SubmitButton>
              </ActionForm>
            ) : (
              <dl className="space-y-2 p-4 text-sm">
                <div><dt className="text-slate-500">Start → completion</dt><dd>{formatDate(c.startDate)} → {formatDate(c.completionDate)}</dd></div>
                <div><dt className="text-slate-500">Mobilisation / retention</dt><dd>{c.mobilizationPercent ?? "—"}% / {c.retentionPercent ?? "—"}%</dd></div>
                <div><dt className="text-slate-500">Defects liability ends</dt><dd>{formatDate(c.defectsLiabilityEnd)}</dd></div>
              </dl>
            )}
          </Card>
          <Card>
            <CardHeader title="Guarantees" />
            {guaranteeRows.length === 0 ? (
              <p className="px-4 py-3 text-sm text-slate-500">None recorded.</p>
            ) : (
              <ul className="divide-y divide-slate-100 text-sm">
                {guaranteeRows.map((g) => (
                  <li key={g.id} className="px-4 py-2.5">
                    <p className="font-medium text-slate-900">{GUARANTEE_LABELS[g.kind]} · {formatNaira(g.amountKobo)}</p>
                    <p className="text-xs text-slate-500">{g.issuer} · {g.status}{g.expiryDate ? ` · expires ${formatDate(g.expiryDate)}` : ""}</p>
                  </li>
                ))}
              </ul>
            )}
            <p className="border-t border-slate-100 px-4 py-2.5 text-xs"><Link href={`/opportunities/${opp.id}`} className="text-navy-700 hover:underline">Open the original bid →</Link></p>
          </Card>
        </div>
      </div>
    </>
  );
}
