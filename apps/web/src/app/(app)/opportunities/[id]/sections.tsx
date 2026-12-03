import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Badge, Button, Card, CardHeader, EmptyState, Field, Input, Select, Textarea, type BadgeTone } from "@/components/ui";
import type { GuaranteeKind } from "@/db/schema";
import { formatDate, formatDateTime } from "@/lib/dates";
import type { BidCostSummary } from "@/lib/finance";
import { formatNaira } from "@/lib/money";
import { GUARANTEE_HELP, GUARANTEE_LABELS, SUBMISSION_METHODS } from "@/lib/procurement";
import {
  addExpenseAction,
  addGuaranteeAction,
  addOpeningResultAction,
  addQuoteAction,
  approveBidAction,
  createContractAction,
  recordOutcomeAction,
  recordSubmissionAction,
  removeExpenseAction,
  removeGuaranteeAction,
  removeOpeningResultAction,
  removeQuoteAction,
  setGuaranteeStatusAction,
  toggleQuoteAction,
  withdrawApprovalAction,
} from "../actions";

export function SmallButton({ children, label, variant = "ghost" }: { children: React.ReactNode; label?: string; variant?: "ghost" | "secondary" }) {
  return (
    <Button type="submit" variant={variant} className="h-7 px-2 text-xs text-slate-600" aria-label={label}>
      {children}
    </Button>
  );
}

// ---- Progress -------------------------------------------------------------

export function WorkflowProgress({ steps }: { steps: { label: string; done: boolean; current: boolean }[] }) {
  return (
    <ol className="mb-6 flex flex-wrap gap-y-2 rounded-lg border border-slate-200 bg-white p-3 text-xs">
      {steps.map((s, i) => (
        <li key={s.label} className="flex items-center">
          <span
            className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium ${
              s.current ? "bg-navy-900 text-white" : s.done ? "bg-emerald-50 text-emerald-800" : "text-slate-500"
            }`}
          >
            <span aria-hidden>{s.done && !s.current ? "✓" : i + 1}</span>
            {s.label}
            {s.current ? <span className="sr-only">(current step)</span> : null}
          </span>
          {i < steps.length - 1 ? <span className="mx-1 text-slate-300" aria-hidden>›</span> : null}
        </li>
      ))}
    </ol>
  );
}

// ---- Pricing -------------------------------------------------------------

interface QuoteRow {
  id: string;
  supplierName: string;
  description: string | null;
  amountKobo: bigint;
  validUntil: string | null;
  selected: boolean;
}

interface ExpenseRow {
  id: string;
  description: string;
  amountKobo: bigint;
  spentOn: string | null;
}

export function PricingSection({
  opportunityId,
  summary,
  tenderFee,
  quotes,
  expenses,
  suppliers,
  editable,
}: {
  opportunityId: string;
  summary: BidCostSummary;
  tenderFee: bigint | null;
  quotes: QuoteRow[];
  expenses: ExpenseRow[];
  suppliers: { id: string; name: string }[];
  editable: boolean;
}) {
  const marginTone = summary.margin === null ? "text-slate-900" : summary.margin < BigInt(0) ? "text-red-700" : "text-emerald-700";
  return (
    <Card>
      <CardHeader title="Pricing & profit" description="Supplier quotes you'll use, bid expenses, and the margin on your bid price." />
      <dl className="grid grid-cols-2 gap-px border-b border-slate-200 bg-slate-200 sm:grid-cols-4">
        {[
          ["Bid price", formatNaira(summary.bidPrice), "text-slate-900"],
          ["Supplier cost", formatNaira(summary.supplierCost), "text-slate-900"],
          ["Expenses & fees", formatNaira(summary.expenses), "text-slate-900"],
          [
            "Margin",
            summary.margin === null ? "Set a bid price" : `${formatNaira(summary.margin)}${summary.marginPercent !== null ? ` (${summary.marginPercent}%)` : ""}`,
            marginTone,
          ],
        ].map(([label, value, tone]) => (
          <div key={label} className="bg-white px-4 py-3">
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className={`mt-0.5 text-sm font-semibold ${tone}`}>{value}</dd>
          </div>
        ))}
      </dl>

      <div className="border-b border-slate-100 px-4 pt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Supplier quotes</div>
      {quotes.length === 0 ? (
        <p className="px-4 py-3 text-sm text-slate-500">No quotes yet. Tick the quotes you&apos;ll use; they count towards your cost.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {quotes.map((q) => (
            <li key={q.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm">
              {editable ? (
                <form action={toggleQuoteAction}>
                  <input type="hidden" name="id" value={q.id} />
                  <input type="hidden" name="selected" value={q.selected ? "false" : "true"} />
                  <button
                    type="submit"
                    aria-label={q.selected ? `Stop using quote from ${q.supplierName}` : `Use quote from ${q.supplierName}`}
                    className={`flex size-5 items-center justify-center rounded border text-xs ${q.selected ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white"}`}
                  >
                    {q.selected ? "✓" : ""}
                  </button>
                </form>
              ) : null}
              <div className="min-w-40 flex-1">
                <p className="font-medium text-slate-900">{q.supplierName}</p>
                <p className="text-xs text-slate-500">{q.description ?? "—"}{q.validUntil ? ` · valid until ${formatDate(q.validUntil)}` : ""}</p>
              </div>
              <span className="tabular-nums">{formatNaira(q.amountKobo)}</span>
              {q.selected ? <Badge tone="green">Using</Badge> : null}
              {editable ? (
                <form action={removeQuoteAction}>
                  <input type="hidden" name="id" value={q.id} />
                  <SmallButton label={`Remove quote from ${q.supplierName}`}>Remove</SmallButton>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {editable ? (
        suppliers.length === 0 ? (
          <p className="border-t border-slate-100 px-4 py-3 text-sm text-slate-500">
            <Link href="/suppliers" className="font-medium text-navy-700 hover:underline">Add suppliers</Link> to record their quotes.
          </p>
        ) : (
          <ActionForm action={addQuoteAction} resetOnSuccess className="border-t border-slate-100 p-4">
            <input type="hidden" name="opportunityId" value={opportunityId} />
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_9rem_9rem_auto] sm:items-end">
              <Field label="Supplier" htmlFor="supplierId">
                <Select id="supplierId" name="supplierId" defaultValue="" required>
                  <option value="" disabled>Choose…</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </Select>
              </Field>
              <Field label="For" htmlFor="quote-description">
                <Input id="quote-description" name="description" maxLength={300} placeholder="e.g. 200 laptops" />
              </Field>
              <Field label="Amount (₦)" htmlFor="quote-amount">
                <Input id="quote-amount" name="amount" inputMode="decimal" required />
              </Field>
              <Field label="Valid until" htmlFor="quote-valid">
                <Input id="quote-valid" name="validUntil" type="date" />
              </Field>
              <SubmitButton variant="secondary">Add quote</SubmitButton>
            </div>
          </ActionForm>
        )
      ) : null}

      <div className="border-y border-slate-100 px-4 pt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Bid expenses</div>
      <ul className="divide-y divide-slate-100">
        {tenderFee ? (
          <li className="flex items-center justify-between px-4 py-2.5 text-sm">
            <span className="text-slate-700">Tender fee (bidding documents)</span>
            <span className="tabular-nums">{formatNaira(tenderFee)}</span>
          </li>
        ) : null}
        {expenses.map((e) => (
          <li key={e.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm">
            <span className="min-w-40 flex-1 text-slate-700">{e.description}{e.spentOn ? <span className="text-xs text-slate-500"> · {formatDate(e.spentOn)}</span> : null}</span>
            <span className="tabular-nums">{formatNaira(e.amountKobo)}</span>
            {editable ? (
              <form action={removeExpenseAction}>
                <input type="hidden" name="id" value={e.id} />
                <SmallButton label={`Remove expense ${e.description}`}>Remove</SmallButton>
              </form>
            ) : null}
          </li>
        ))}
        {!tenderFee && expenses.length === 0 ? <li className="px-4 py-3 text-sm text-slate-500">No expenses yet.</li> : null}
      </ul>
      {editable ? (
        <ActionForm action={addExpenseAction} resetOnSuccess className="border-t border-slate-100 p-4">
          <input type="hidden" name="opportunityId" value={opportunityId} />
          <div className="grid gap-3 sm:grid-cols-[1fr_9rem_9rem_auto] sm:items-end">
            <Field label="Expense" htmlFor="expense-description">
              <Input id="expense-description" name="description" required maxLength={200} placeholder="e.g. Bid bond bank charges, transport, printing" />
            </Field>
            <Field label="Amount (₦)" htmlFor="expense-amount">
              <Input id="expense-amount" name="amount" inputMode="decimal" required />
            </Field>
            <Field label="Date" htmlFor="expense-date">
              <Input id="expense-date" name="spentOn" type="date" />
            </Field>
            <SubmitButton variant="secondary">Add expense</SubmitButton>
          </div>
        </ActionForm>
      ) : null}
    </Card>
  );
}

// ---- Guarantees ------------------------------------------------------------

interface GuaranteeRow {
  id: string;
  kind: GuaranteeKind;
  issuer: string;
  reference: string | null;
  amountKobo: bigint;
  expiryDate: string | null;
  status: "active" | "returned" | "claimed";
  expired: boolean;
}

const GUARANTEE_STATUS_TONE: Record<GuaranteeRow["status"], BadgeTone> = { active: "blue", returned: "gray", claimed: "red" };

export function GuaranteesSection({ opportunityId, guarantees, editable, suggestedBidSecurity }: { opportunityId: string; guarantees: GuaranteeRow[]; editable: boolean; suggestedBidSecurity: bigint | null }) {
  return (
    <Card>
      <CardHeader title="Bid security & guarantees" description="Bank guarantees or insurance bonds. You'll get an alert before any active one expires." />
      {guarantees.length === 0 ? (
        <p className="px-4 py-3 text-sm text-slate-500">
          None recorded.{suggestedBidSecurity ? ` If the tender asks for 2% bid security, that's about ${formatNaira(suggestedBidSecurity)}.` : ""}
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {guarantees.map((g) => (
            <li key={g.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
              <div className="min-w-48 flex-1">
                <p className="font-medium text-slate-900">{GUARANTEE_LABELS[g.kind]} · {formatNaira(g.amountKobo)}</p>
                <p className="text-xs text-slate-500">
                  {g.issuer}{g.reference ? ` · ${g.reference}` : ""}
                  {g.expiryDate ? <> · expires <span className={g.expired && g.status === "active" ? "font-medium text-red-700" : ""}>{formatDate(g.expiryDate)}</span></> : ""}
                </p>
              </div>
              <Badge tone={g.expired && g.status === "active" ? "red" : GUARANTEE_STATUS_TONE[g.status]}>
                {g.expired && g.status === "active" ? "Expired" : g.status === "active" ? "Active" : g.status === "returned" ? "Returned" : "Claimed"}
              </Badge>
              {editable ? (
                <div className="flex items-center gap-1">
                  <form action={setGuaranteeStatusAction} className="flex items-center gap-1">
                    <input type="hidden" name="id" value={g.id} />
                    <label htmlFor={`gstatus-${g.id}`} className="sr-only">Status</label>
                    <Select id={`gstatus-${g.id}`} name="status" defaultValue={g.status} className="h-7 w-28 text-xs">
                      <option value="active">Active</option>
                      <option value="returned">Returned</option>
                      <option value="claimed">Claimed</option>
                    </Select>
                    <SmallButton variant="secondary">Set</SmallButton>
                  </form>
                  <form action={removeGuaranteeAction}>
                    <input type="hidden" name="id" value={g.id} />
                    <SmallButton label={`Remove ${GUARANTEE_LABELS[g.kind]}`}>Remove</SmallButton>
                  </form>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {editable ? (
        <ActionForm action={addGuaranteeAction} resetOnSuccess className="border-t border-slate-100 p-4">
          <input type="hidden" name="opportunityId" value={opportunityId} />
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Type" htmlFor="g-kind">
              <Select id="g-kind" name="kind" defaultValue="bid_security" required>
                {(Object.keys(GUARANTEE_LABELS) as GuaranteeKind[]).map((k) => (
                  <option key={k} value={k} title={GUARANTEE_HELP[k]}>{GUARANTEE_LABELS[k]}</option>
                ))}
              </Select>
            </Field>
            <Field label="Bank / insurer" htmlFor="g-issuer">
              <Input id="g-issuer" name="issuer" required maxLength={150} placeholder="e.g. Zenith Bank" />
            </Field>
            <Field label="Reference" htmlFor="g-ref">
              <Input id="g-ref" name="reference" maxLength={100} />
            </Field>
            <Field label="Amount (₦)" htmlFor="g-amount">
              <Input id="g-amount" name="amount" inputMode="decimal" required />
            </Field>
            <Field label="Expiry date" htmlFor="g-expiry">
              <Input id="g-expiry" name="expiryDate" type="date" />
            </Field>
            <div className="flex items-end"><SubmitButton variant="secondary">Add guarantee</SubmitButton></div>
          </div>
        </ActionForm>
      ) : null}
    </Card>
  );
}

// ---- Approval and submission ---------------------------------------------

export function SubmissionSection({
  opportunityId,
  approvedAt,
  approverName,
  approvalNote,
  submittedAt,
  submitterName,
  submissionMethod,
  submissionReference,
  blockers,
  isAdmin,
  editable,
  validUntil,
}: {
  opportunityId: string;
  approvedAt: Date | null;
  approverName: string | null;
  approvalNote: string | null;
  submittedAt: Date | null;
  submitterName: string | null;
  submissionMethod: string | null;
  submissionReference: string | null;
  blockers: string[];
  isAdmin: boolean;
  editable: boolean;
  validUntil: Date | null;
}) {
  return (
    <Card>
      <CardHeader title="Approval & submission" description="Management signs off, then the team records how and when the bid was submitted." />
      <div className="space-y-4 p-4 text-sm">
        <div>
          <p className="font-medium text-slate-900">1. Management approval</p>
          {approvedAt ? (
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <Badge tone="green">Approved</Badge>
              <span className="text-slate-600">by {approverName ?? "—"} on {formatDateTime(approvedAt)}</span>
              {approvalNote ? <span className="w-full text-xs text-slate-500">&ldquo;{approvalNote}&rdquo;</span> : null}
              {isAdmin && !submittedAt ? (
                <form action={withdrawApprovalAction}>
                  <input type="hidden" name="id" value={opportunityId} />
                  <SmallButton>Withdraw approval</SmallButton>
                </form>
              ) : null}
            </div>
          ) : isAdmin ? (
            <ActionForm action={approveBidAction} className="mt-2 space-y-2">
              <input type="hidden" name="id" value={opportunityId} />
              {blockers.length > 0 ? (
                <p className="text-xs text-amber-800">Not everything is ready: {blockers.join("; ")}. You can still approve, but note why.</p>
              ) : (
                <p className="text-xs text-emerald-700">All required documents are ready.</p>
              )}
              <Textarea name="note" aria-label="Approval note" maxLength={1000} rows={2} placeholder="Optional note, e.g. approved at ₦48.5m, PENCOM renewal in progress" />
              <SubmitButton>Approve for submission</SubmitButton>
            </ActionForm>
          ) : (
            <p className="mt-1 text-slate-500">Waiting for an administrator to approve.</p>
          )}
        </div>

        <div className="border-t border-slate-100 pt-4">
          <p className="font-medium text-slate-900">2. Submission</p>
          {submittedAt ? (
            <div className="mt-1 space-y-1">
              <p className="flex flex-wrap items-center gap-2">
                <Badge tone="navy">Submitted</Badge>
                <span className="text-slate-600">{formatDateTime(submittedAt)}{submitterName ? ` by ${submitterName}` : ""}</span>
              </p>
              <p className="text-xs text-slate-500">
                {submissionMethod ?? "Method not recorded"}{submissionReference ? ` · receipt/reference ${submissionReference}` : ""}
                {validUntil ? ` · bid valid until ${formatDateTime(validUntil)}` : ""}
              </p>
            </div>
          ) : editable ? (
            approvedAt ? (
              <ActionForm action={recordSubmissionAction} className="mt-2">
                <input type="hidden" name="id" value={opportunityId} />
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Submitted at" htmlFor="submittedAt" hint="Leave empty for now.">
                    <Input id="submittedAt" name="submittedAt" type="datetime-local" />
                  </Field>
                  <Field label="How" htmlFor="submissionMethod">
                    <Select id="submissionMethod" name="submissionMethod" defaultValue={SUBMISSION_METHODS[0]}>
                      {SUBMISSION_METHODS.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Receipt / reference" htmlFor="submissionReference">
                    <Input id="submissionReference" name="submissionReference" maxLength={150} />
                  </Field>
                </div>
                <div className="mt-3"><SubmitButton>Record submission</SubmitButton></div>
              </ActionForm>
            ) : (
              <p className="mt-1 text-slate-500">Available after approval.</p>
            )
          ) : (
            <p className="mt-1 text-slate-500">Not submitted yet.</p>
          )}
        </div>
      </div>
    </Card>
  );
}

// ---- Bid opening and outcome ---------------------------------------------

export function OpeningSection({
  opportunityId,
  results,
  bidOpeningAt,
  ourPrice,
  editable,
}: {
  opportunityId: string;
  results: { id: string; bidderName: string; priceKobo: bigint | null; isUs: boolean; notes: string | null }[];
  bidOpeningAt: Date | null;
  ourPrice: bigint | null;
  editable: boolean;
}) {
  const ranked = [...results].sort((a, b) => {
    if (a.priceKobo === null) return 1;
    if (b.priceKobo === null) return -1;
    return a.priceKobo < b.priceKobo ? -1 : a.priceKobo > b.priceKobo ? 1 : 0;
  });
  return (
    <Card>
      <CardHeader title="Bid opening" description={`Prices read out at the public opening${bidOpeningAt ? ` (${formatDateTime(bidOpeningAt)})` : ""}. Useful for pricing future bids.`} />
      {ranked.length === 0 ? (
        <p className="px-4 py-3 text-sm text-slate-500">Nothing recorded yet.</p>
      ) : (
        <ol className="divide-y divide-slate-100">
          {ranked.map((r, i) => (
            <li key={r.id} className={`flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm ${r.isUs ? "bg-gold-100/50" : ""}`}>
              <span className="w-6 text-xs text-slate-500">#{i + 1}</span>
              <span className="min-w-40 flex-1 font-medium text-slate-900">{r.bidderName}{r.isUs ? " (us)" : ""}{r.notes ? <span className="block text-xs font-normal text-slate-500">{r.notes}</span> : null}</span>
              <span className="tabular-nums">{formatNaira(r.priceKobo)}</span>
              {editable ? (
                <form action={removeOpeningResultAction}>
                  <input type="hidden" name="id" value={r.id} />
                  <SmallButton label={`Remove ${r.bidderName}`}>Remove</SmallButton>
                </form>
              ) : null}
            </li>
          ))}
        </ol>
      )}
      {editable ? (
        <ActionForm action={addOpeningResultAction} resetOnSuccess className="border-t border-slate-100 p-4">
          <input type="hidden" name="opportunityId" value={opportunityId} />
          <div className="grid gap-3 sm:grid-cols-[1fr_10rem_1fr_auto] sm:items-end">
            <Field label="Bidder" htmlFor="bidderName">
              <Input id="bidderName" name="bidderName" required maxLength={200} />
            </Field>
            <Field label="Price read out (₦)" htmlFor="opening-price">
              <Input id="opening-price" name="price" inputMode="decimal" />
            </Field>
            <Field label="Note" htmlFor="opening-notes">
              <Input id="opening-notes" name="notes" maxLength={500} placeholder="e.g. no bid security" />
            </Field>
            <SubmitButton variant="secondary">Add</SubmitButton>
          </div>
          <label className="mt-2 flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" name="isUs" className="size-4 rounded border-slate-300" /> This is our bid{ourPrice ? ` (${formatNaira(ourPrice)})` : ""}
          </label>
        </ActionForm>
      ) : null}
    </Card>
  );
}

export function OutcomeSection({
  opportunityId,
  stage,
  outcomeNote,
  contractId,
  bidPrice,
  editable,
}: {
  opportunityId: string;
  stage: string;
  outcomeNote: string | null;
  contractId: string | null;
  bidPrice: bigint | null;
  editable: boolean;
}) {
  return (
    <Card>
      <CardHeader title="Outcome & contract" />
      <div className="space-y-4 p-4 text-sm">
        {stage === "won" || stage === "lost" || stage === "cancelled" ? (
          <p className="flex flex-wrap items-center gap-2">
            <Badge tone={stage === "won" ? "green" : stage === "lost" ? "red" : "gray"}>{stage === "won" ? "Awarded" : stage === "lost" ? "Not awarded" : "Cancelled"}</Badge>
            {outcomeNote ? <span className="text-slate-600">{outcomeNote}</span> : null}
          </p>
        ) : null}
        {editable && stage !== "won" ? (
          <ActionForm action={recordOutcomeAction} className="space-y-2">
            <input type="hidden" name="id" value={opportunityId} />
            <div className="grid gap-3 sm:grid-cols-[12rem_1fr_auto] sm:items-end">
              <Field label="Result" htmlFor="outcome-result">
                <Select id="outcome-result" name="outcome" defaultValue="won">
                  <option value="won">Awarded to us</option>
                  <option value="lost">Not awarded</option>
                  <option value="cancelled">Tender cancelled</option>
                </Select>
              </Field>
              <Field label="Note" htmlFor="outcomeNote">
                <Input id="outcomeNote" name="outcomeNote" maxLength={2000} placeholder="e.g. lowest evaluated bid; or lost on price to X" />
              </Field>
              <SubmitButton variant="secondary">Record outcome</SubmitButton>
            </div>
          </ActionForm>
        ) : null}
        {stage === "won" ? (
          contractId ? (
            <p>
              <Link href={`/contracts/${contractId}`} className="font-medium text-navy-700 hover:underline">Open the contract →</Link>
            </p>
          ) : editable ? (
            <ActionForm action={createContractAction} className="space-y-2">
              <input type="hidden" name="opportunityId" value={opportunityId} />
              <p className="text-slate-700">Create the contract to track milestones, invoices, payments and retention.</p>
              <div className="grid gap-3 sm:grid-cols-[1fr_1fr_10rem_auto] sm:items-end">
                <Field label="Contract sum (₦)" htmlFor="contractSum">
                  <Input id="contractSum" name="contractSum" inputMode="decimal" required defaultValue={bidPrice ? (bidPrice / BigInt(100)).toString() : ""} />
                </Field>
                <Field label="Contract / award number" htmlFor="contractNumber">
                  <Input id="contractNumber" name="contractNumber" maxLength={120} />
                </Field>
                <Field label="Award date" htmlFor="awardDate">
                  <Input id="awardDate" name="awardDate" type="date" />
                </Field>
                <SubmitButton>Create contract</SubmitButton>
              </div>
            </ActionForm>
          ) : (
            <EmptyState title="No contract yet" />
          )
        ) : null}
      </div>
    </Card>
  );
}
