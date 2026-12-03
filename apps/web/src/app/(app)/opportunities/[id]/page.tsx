import type { Metadata } from "next";
import { and, asc, eq, isNull } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Printer } from "lucide-react";
import { ActionForm, ConfirmSubmitButton, SubmitButton } from "@/components/action-form";
import { OpportunityFields } from "@/components/opportunity-fields";
import { DeadlineText, STAGE_LABELS, StageBadge } from "@/components/status";
import { Badge, Button, ButtonLink, Card, CardHeader, EmptyState, Field, Input, Notice, PageHeader, Select, type BadgeTone } from "@/components/ui";
import { getDb, schema } from "@/db";
import { opportunityStage } from "@/db/schema";
import { canEdit, requireUser } from "@/lib/auth/dal";
import { APP_TIME_ZONE, dateKeyIn, daysBetween, formatDate, formatDateTime, todayIn } from "@/lib/dates";
import { bidCostSummary, bidValidUntil } from "@/lib/finance";
import { formatNaira } from "@/lib/money";
import { CATEGORY_LABELS } from "@/lib/procurement";
import { listActiveUsers, listCompanies, OPEN_STAGES } from "@/lib/queries";
import { REQUIREMENT_LABELS, requirementState, type RequirementState } from "@/lib/readiness";
import {
  addRequirementAction,
  addStandardRequirementsAction,
  addTaskAction,
  changeStageAction,
  deleteOpportunityAction,
  deleteTaskAction,
  duplicateOpportunityAction,
  linkRequirementAction,
  removeRequirementAction,
  toggleTaskAction,
  updateOpportunityAction,
} from "../actions";
import { GuaranteesSection, OpeningSection, OutcomeSection, PricingSection, SubmissionSection, WorkflowProgress } from "./sections";

export const metadata: Metadata = { title: "Bid" };

const REQ_TONES: Record<RequirementState, BadgeTone> = {
  ready: "green",
  missing: "gray",
  expired: "red",
  expires_before_deadline: "amber",
};

const ERRORS: Record<string, string> = {
  "has-contract": "This bid has a contract, so it can't be deleted.",
  awarded: "Awarded bids can't be deleted.",
};

export default async function OpportunityPage({ params, searchParams }: PageProps<"/opportunities/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const db = getDb();
  const [opp] = await db.select().from(schema.opportunities).where(eq(schema.opportunities.id, id)).limit(1);
  if (!opp) notFound();

  const [requirements, taskRows, documents, users, companies, quoteRows, expenseRows, guaranteeRows, openingRows, supplierRows, contractRows, people] = await Promise.all([
    db
      .select({
        id: schema.opportunityRequirements.id,
        label: schema.opportunityRequirements.label,
        documentId: schema.opportunityRequirements.documentId,
        docTitle: schema.complianceDocuments.title,
        expiryDate: schema.complianceDocuments.expiryDate,
        archivedAt: schema.complianceDocuments.archivedAt,
      })
      .from(schema.opportunityRequirements)
      .leftJoin(schema.complianceDocuments, eq(schema.complianceDocuments.id, schema.opportunityRequirements.documentId))
      .where(eq(schema.opportunityRequirements.opportunityId, id))
      .orderBy(asc(schema.opportunityRequirements.createdAt)),
    db
      .select({
        id: schema.tasks.id,
        title: schema.tasks.title,
        done: schema.tasks.done,
        dueDate: schema.tasks.dueDate,
        assignee: schema.users.name,
      })
      .from(schema.tasks)
      .leftJoin(schema.users, eq(schema.users.id, schema.tasks.assigneeId))
      .where(eq(schema.tasks.opportunityId, id))
      .orderBy(asc(schema.tasks.done), asc(schema.tasks.dueDate), asc(schema.tasks.createdAt)),
    // Only this company's documents can satisfy its requirements.
    db
      .select({ id: schema.complianceDocuments.id, title: schema.complianceDocuments.title, expiryDate: schema.complianceDocuments.expiryDate })
      .from(schema.complianceDocuments)
      .where(and(isNull(schema.complianceDocuments.archivedAt), eq(schema.complianceDocuments.companyId, opp.companyId)))
      .orderBy(asc(schema.complianceDocuments.title)),
    listActiveUsers(),
    listCompanies(),
    db
      .select({
        id: schema.quotes.id,
        supplierName: schema.suppliers.name,
        description: schema.quotes.description,
        amountKobo: schema.quotes.amountKobo,
        validUntil: schema.quotes.validUntil,
        selected: schema.quotes.selected,
      })
      .from(schema.quotes)
      .innerJoin(schema.suppliers, eq(schema.suppliers.id, schema.quotes.supplierId))
      .where(eq(schema.quotes.opportunityId, id))
      .orderBy(asc(schema.quotes.amountKobo)),
    db.select().from(schema.bidExpenses).where(eq(schema.bidExpenses.opportunityId, id)).orderBy(asc(schema.bidExpenses.createdAt)),
    db.select().from(schema.guarantees).where(eq(schema.guarantees.opportunityId, id)).orderBy(asc(schema.guarantees.createdAt)),
    db.select().from(schema.bidOpeningResults).where(eq(schema.bidOpeningResults.opportunityId, id)),
    db.select({ id: schema.suppliers.id, name: schema.suppliers.name }).from(schema.suppliers).orderBy(asc(schema.suppliers.name)),
    db.select({ id: schema.contracts.id }).from(schema.contracts).where(eq(schema.contracts.opportunityId, id)).limit(1),
    db.select({ id: schema.users.id, name: schema.users.name }).from(schema.users),
  ]);

  const today = todayIn();
  const nameOf = (userId: string | null) => people.find((p) => p.id === userId)?.name ?? null;
  const companyName = companies.find((c) => c.id === opp.companyId)?.name ?? "Archived company";
  const reqs = requirements.map((r) => ({
    ...r,
    state: requirementState(r.documentId ? { expiryDate: r.expiryDate, archived: r.archivedAt !== null } : null, today, opp.submissionDeadline),
  }));
  const ready = reqs.filter((r) => r.state === "ready").length;
  const problems = reqs.filter((r) => r.state !== "ready");
  const daysLeft = opp.submissionDeadline ? daysBetween(today, dateKeyIn(opp.submissionDeadline, APP_TIME_ZONE)) : null;
  const isOpen = OPEN_STAGES.includes(opp.stage);
  const editable = canEdit(user);
  const openTasks = taskRows.filter((t) => !t.done).length;
  const summary = bidCostSummary({
    bidPrice: opp.bidPriceKobo,
    tenderFee: opp.tenderFeeKobo,
    selectedQuotes: quoteRows.filter((q) => q.selected).map((q) => q.amountKobo),
    expenses: expenseRows.map((e) => e.amountKobo),
  });
  const contractId = contractRows[0]?.id ?? null;
  const decided = ["won", "lost", "cancelled"].includes(opp.stage);
  const steps = [
    { label: "Identified", done: true, current: opp.stage === "identified" && !opp.approvedAt },
    { label: "Preparing", done: opp.stage !== "identified" || Boolean(opp.approvedAt), current: opp.stage === "preparing" && !opp.approvedAt },
    { label: "Approved", done: Boolean(opp.approvedAt), current: Boolean(opp.approvedAt) && !opp.submittedAt && isOpen },
    { label: "Submitted", done: Boolean(opp.submittedAt), current: opp.stage === "submitted" },
    { label: opp.stage === "lost" ? "Not awarded" : opp.stage === "cancelled" ? "Cancelled" : "Awarded", done: decided, current: decided && !contractId },
    { label: "Contract", done: Boolean(contractId), current: Boolean(contractId) },
  ];
  const blockers = problems.map((p) => `${p.label} (${REQUIREMENT_LABELS[p.state].toLowerCase()})`);
  if (opp.bidPriceKobo === null) blockers.push("no bid price set");
  const schedule = [
    ["Pre-bid meeting", opp.preBidMeetingAt ? formatDateTime(opp.preBidMeetingAt) : null],
    ["Site visit", opp.siteVisitAt ? formatDateTime(opp.siteVisitAt) : null],
    ["Clarifications by", opp.clarificationDeadline ? formatDate(opp.clarificationDeadline) : null],
    ["Submission deadline", opp.submissionDeadline ? formatDateTime(opp.submissionDeadline) : null],
    ["Bid opening", opp.bidOpeningAt ? formatDateTime(opp.bidOpeningAt) : null],
    ["Bid valid until", formatMaybe(bidValidUntil(opp.submissionDeadline, opp.bidValidityDays))],
  ].filter((row): row is [string, string] => row[1] !== null);
  const suggestedBidSecurity = opp.bidPriceKobo ? (opp.bidPriceKobo * BigInt(2)) / BigInt(100) : null;

  return (
    <>
      <div className="mb-2 text-sm"><Link href="/opportunities" className="text-slate-500 hover:underline">← Bids & tenders</Link></div>
      {sp.saved ? <div className="mb-4"><Notice tone="success">Bid saved.</Notice></div> : null}
      {typeof sp.error === "string" && ERRORS[sp.error] ? <div className="mb-4"><Notice tone="error">{ERRORS[sp.error]}</Notice></div> : null}
      <PageHeader
        title={opp.title}
        description={`${companyName} → ${opp.buyer}${opp.referenceNumber ? ` · ${opp.referenceNumber}` : ""}`}
        actions={
          <>
            <ButtonLink href={`/opportunities/${opp.id}/pack`} variant="secondary"><Printer className="size-4" aria-hidden /> Bid pack checklist</ButtonLink>
            <StageBadge stage={opp.stage} />
          </>
        }
      />

      <WorkflowProgress steps={steps} />

      {isOpen && problems.length > 0 ? (
        <div className="mb-4">
          <Notice tone="error">
            {problems.length} required document{problems.length === 1 ? " isn't" : "s aren't"} ready for submission:{" "}
            {problems.map((p) => `${p.label} (${REQUIREMENT_LABELS[p.state].toLowerCase()})`).join("; ")}.
          </Notice>
        </div>
      ) : null}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs font-medium text-slate-500">Deadline</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">{formatDateTime(opp.submissionDeadline)}</p>
          <DeadlineText daysLeft={daysLeft} closed={!isOpen} />
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs font-medium text-slate-500">Documents ready</p>
          <p className={`mt-1 text-xl font-semibold ${ready < reqs.length ? "text-amber-700" : "text-emerald-700"}`}>{ready}/{reqs.length}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs font-medium text-slate-500">Bid price</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">{formatNaira(opp.bidPriceKobo)}</p>
          {summary.marginPercent !== null ? <span className={`text-xs ${summary.marginPercent < 0 ? "text-red-700" : "text-emerald-700"}`}>Margin {summary.marginPercent}%</span> : null}
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs font-medium text-slate-500">Open tasks</p>
          <p className="mt-1 text-xl font-semibold text-slate-900">{openTasks}</p>
        </div>
      </div>

      <nav aria-label="Sections" className="mb-4 flex flex-wrap gap-1 text-xs">
        {[
          ["#documents", "Documents"],
          ["#tasks", "Tasks"],
          ["#pricing", "Pricing"],
          ["#guarantees", "Guarantees"],
          ["#submission", "Approval & submission"],
          ["#opening", "Bid opening"],
          ["#outcome", "Outcome"],
          ["#details", "Details"],
        ].map(([href, label]) => (
          <a key={href} href={href} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-slate-700 hover:bg-slate-50">{label}</a>
        ))}
      </nav>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <Card id="documents">
            <CardHeader
              title="Required documents"
              description="Link each eligibility requirement to a document in the vault."
              action={
                editable ? (
                  <form action={addStandardRequirementsAction}>
                    <input type="hidden" name="id" value={opp.id} />
                    <Button type="submit" variant="ghost" className="h-7 text-xs">Add standard list</Button>
                  </form>
                ) : null
              }
            />
            {reqs.length === 0 ? (
              <EmptyState title="No requirements yet" description="Add the documents this tender asks for." />
            ) : (
              <ul className="divide-y divide-slate-100">
                {reqs.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <div className="min-w-48 flex-1">
                      <p className="text-sm font-medium text-slate-900">{r.label}</p>
                      {r.documentId && r.docTitle ? (
                        <p className="text-xs text-slate-500">
                          <Link href={`/documents/${r.documentId}`} className="hover:underline">{r.docTitle}</Link>
                          {r.expiryDate ? ` · expires ${formatDate(r.expiryDate)}` : " · no expiry"}
                        </p>
                      ) : (
                        <p className="text-xs text-slate-500">No document linked</p>
                      )}
                    </div>
                    <Badge tone={REQ_TONES[r.state]}>{REQUIREMENT_LABELS[r.state]}</Badge>
                    {editable ? (
                      <div className="flex items-center gap-2">
                        <form action={linkRequirementAction} className="flex items-center gap-1">
                          <input type="hidden" name="id" value={r.id} />
                          <label htmlFor={`doc-${r.id}`} className="sr-only">Linked document for {r.label}</label>
                          <Select id={`doc-${r.id}`} name="documentId" defaultValue={r.documentId ?? ""} className="h-8 w-48 text-xs">
                            <option value="">No document</option>
                            {documents.map((d) => (
                              <option key={d.id} value={d.id}>{d.title}{d.expiryDate ? ` (exp. ${formatDate(d.expiryDate)})` : ""}</option>
                            ))}
                          </Select>
                          <Button type="submit" variant="secondary" className="h-8 px-2 text-xs">Link</Button>
                        </form>
                        <form action={removeRequirementAction}>
                          <input type="hidden" name="id" value={r.id} />
                          <Button type="submit" variant="ghost" className="h-8 px-2 text-xs text-slate-500" aria-label={`Remove ${r.label}`}>Remove</Button>
                        </form>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            {editable ? (
              <ActionForm action={addRequirementAction} resetOnSuccess className="border-t border-slate-200 p-4">
                <input type="hidden" name="opportunityId" value={opp.id} />
                <div className="flex flex-wrap items-end gap-3">
                  <Field label="Add requirement" htmlFor="label" className="min-w-56 flex-1">
                    <Input id="label" name="label" required maxLength={250} placeholder="e.g. Evidence of similar jobs" />
                  </Field>
                  <Field label="Document" htmlFor="documentId">
                    <Select id="documentId" name="documentId" defaultValue="" className="w-52">
                      <option value="">Link later</option>
                      {documents.map((d) => (
                        <option key={d.id} value={d.id}>{d.title}</option>
                      ))}
                    </Select>
                  </Field>
                  <SubmitButton variant="secondary">Add</SubmitButton>
                </div>
              </ActionForm>
            ) : null}
          </Card>

          <Card id="tasks">
            <CardHeader title="Tasks" description="What needs doing before submission." />
            {taskRows.length === 0 ? (
              <EmptyState title="No tasks yet" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {taskRows.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                    {editable ? (
                      <form action={toggleTaskAction}>
                        <input type="hidden" name="id" value={t.id} />
                        <input type="hidden" name="done" value={t.done ? "false" : "true"} />
                        <button
                          type="submit"
                          aria-label={t.done ? `Mark "${t.title}" as not done` : `Mark "${t.title}" as done`}
                          className={`flex size-5 items-center justify-center rounded border text-xs ${t.done ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white"}`}
                        >
                          {t.done ? "✓" : ""}
                        </button>
                      </form>
                    ) : null}
                    <div className="min-w-40 flex-1">
                      <p className={`text-sm ${t.done ? "text-slate-400 line-through" : "text-slate-900"}`}>{t.title}</p>
                      <p className="text-xs text-slate-500">
                        {t.assignee ?? "Unassigned"}
                        {t.dueDate ? ` · due ${formatDate(t.dueDate)}` : ""}
                        {!t.done && t.dueDate && t.dueDate < today ? <span className="text-red-700"> · overdue</span> : null}
                      </p>
                    </div>
                    {editable ? (
                      <form action={deleteTaskAction}>
                        <input type="hidden" name="id" value={t.id} />
                        <Button type="submit" variant="ghost" className="h-7 px-2 text-xs text-slate-500" aria-label={`Delete task ${t.title}`}>Delete</Button>
                      </form>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            {editable ? (
              <ActionForm action={addTaskAction} resetOnSuccess className="border-t border-slate-200 p-4">
                <input type="hidden" name="opportunityId" value={opp.id} />
                <div className="flex flex-wrap items-end gap-3">
                  <Field label="New task" htmlFor="task-title" className="min-w-56 flex-1">
                    <Input id="task-title" name="title" required maxLength={250} placeholder="e.g. Get bank reference letter" />
                  </Field>
                  <Field label="Assign to" htmlFor="assigneeId">
                    <Select id="assigneeId" name="assigneeId" defaultValue="" className="w-40">
                      <option value="">Unassigned</option>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>{u.name}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Due" htmlFor="dueDate">
                    <Input id="dueDate" name="dueDate" type="date" className="w-40" />
                  </Field>
                  <SubmitButton variant="secondary">Add task</SubmitButton>
                </div>
              </ActionForm>
            ) : null}
          </Card>


          <div id="pricing">
            <PricingSection
              opportunityId={opp.id}
              summary={summary}
              tenderFee={opp.tenderFeeKobo}
              quotes={quoteRows}
              expenses={expenseRows}
              suppliers={supplierRows}
              editable={editable}
            />
          </div>
          <div id="guarantees">
            <GuaranteesSection
              opportunityId={opp.id}
              editable={editable}
              suggestedBidSecurity={suggestedBidSecurity}
              guarantees={guaranteeRows.map((g) => ({ ...g, expired: g.expiryDate !== null && g.expiryDate < today }))}
            />
          </div>
          <div id="submission">
            <SubmissionSection
              opportunityId={opp.id}
              approvedAt={opp.approvedAt}
              approverName={nameOf(opp.approvedById)}
              approvalNote={opp.approvalNote}
              submittedAt={opp.submittedAt}
              submitterName={nameOf(opp.submittedById)}
              submissionMethod={opp.submissionMethod}
              submissionReference={opp.submissionReference}
              blockers={blockers}
              isAdmin={user.role === "admin"}
              editable={editable}
              validUntil={bidValidUntil(opp.submittedAt ? opp.submissionDeadline ?? opp.submittedAt : null, opp.bidValidityDays)}
            />
          </div>
          <div id="opening">
            <OpeningSection opportunityId={opp.id} results={openingRows} bidOpeningAt={opp.bidOpeningAt} ourPrice={opp.bidPriceKobo} editable={editable} />
          </div>
          <div id="outcome">
            <OutcomeSection opportunityId={opp.id} stage={opp.stage} outcomeNote={opp.outcomeNote} contractId={contractId} bidPrice={opp.bidPriceKobo} editable={editable} />
          </div>

          <Card id="details">
            <CardHeader title="Bid details" />
            {editable ? (
              <ActionForm action={updateOpportunityAction} className="space-y-4 p-4">
                <input type="hidden" name="id" value={opp.id} />
                <OpportunityFields opp={opp} users={users} companies={companies} />
                <SubmitButton>Save changes</SubmitButton>
              </ActionForm>
            ) : (
              <dl className="grid gap-3 p-4 text-sm sm:grid-cols-2">
                <div><dt className="text-slate-500">Category</dt><dd>{opp.category ? CATEGORY_LABELS[opp.category as keyof typeof CATEGORY_LABELS] ?? opp.category : "—"}</dd></div>
                <div><dt className="text-slate-500">Method</dt><dd>{opp.procurementMethod ?? "—"}</dd></div>
                <div><dt className="text-slate-500">Location</dt><dd>{opp.location ?? "—"}</dd></div>
                <div><dt className="text-slate-500">Estimated value</dt><dd>{formatNaira(opp.estimatedValueKobo)}</dd></div>
                <div className="sm:col-span-2"><dt className="text-slate-500">Notes</dt><dd className="whitespace-pre-wrap">{opp.notes ?? "—"}</dd></div>
              </dl>
            )}
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader title="Schedule" />
            {schedule.length === 0 ? (
              <p className="px-4 py-3 text-sm text-slate-500">No dates set yet.</p>
            ) : (
              <dl className="divide-y divide-slate-100 text-sm">
                {schedule.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-3 px-4 py-2.5">
                    <dt className="text-slate-500">{label}</dt>
                    <dd className="text-right font-medium text-slate-900">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Card>

          {editable ? (
            <Card className="p-4">
              <p className="text-sm font-medium text-slate-900">Stage</p>
              <form action={changeStageAction} className="mt-3 flex gap-2">
                <input type="hidden" name="id" value={opp.id} />
                <label htmlFor="stage" className="sr-only">Stage</label>
                <Select id="stage" name="stage" defaultValue={opp.stage}>
                  {opportunityStage.enumValues.map((s) => (
                    <option key={s} value={s}>{STAGE_LABELS[s]}</option>
                  ))}
                </Select>
                <Button type="submit" variant="secondary">Update</Button>
              </form>
              <p className="mt-2 text-xs text-slate-500">Deadline reminders are sent while a bid is Identified or Preparing.</p>
            </Card>
          ) : null}

          {editable && companies.length > 1 ? (
            <Card className="p-4">
              <p className="text-sm font-medium text-slate-900">Bid with another company</p>
              <p className="mt-1 text-xs text-slate-500">Copies the tender details and requirements to a new bid, linked to that company&apos;s documents.</p>
              <form action={duplicateOpportunityAction} className="mt-3 flex gap-2">
                <input type="hidden" name="id" value={opp.id} />
                <label htmlFor="dup-company" className="sr-only">Company</label>
                <Select id="dup-company" name="companyId" defaultValue="">
                  <option value="" disabled>Choose company…</option>
                  {companies.filter((c) => c.id !== opp.companyId).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </Select>
                <Button type="submit" variant="secondary">Copy</Button>
              </form>
            </Card>
          ) : null}

          {user.role === "admin" && !contractId ? (
            <Card className="p-4">
              <p className="text-sm font-medium text-slate-900">Delete bid</p>
              <p className="mt-1 text-xs text-slate-500">Removes the bid with its requirements, quotes and tasks. Documents in the vault are not affected.</p>
              <form action={deleteOpportunityAction} className="mt-3">
                <input type="hidden" name="id" value={opp.id} />
                <ConfirmSubmitButton message="Delete this bid permanently? This can't be undone.">Delete bid</ConfirmSubmitButton>
              </form>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}

function formatMaybe(value: Date | null): string | null {
  return value ? formatDateTime(value) : null;
}
