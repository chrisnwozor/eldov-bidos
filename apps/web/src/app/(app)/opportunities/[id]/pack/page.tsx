import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/print-button";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/auth/dal";
import { formatDate, formatDateTime, todayIn } from "@/lib/dates";
import { formatNaira } from "@/lib/money";
import { GUARANTEE_LABELS } from "@/lib/procurement";
import { REQUIREMENT_LABELS, requirementState } from "@/lib/readiness";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Bid pack checklist" };

export default async function BidPackPage({ params }: PageProps<"/opportunities/[id]/pack">) {
  await requireUser();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = getDb();
  const [row] = await db
    .select({ opp: schema.opportunities, company: schema.companies })
    .from(schema.opportunities)
    .innerJoin(schema.companies, eq(schema.companies.id, schema.opportunities.companyId))
    .where(eq(schema.opportunities.id, id))
    .limit(1);
  if (!row) notFound();
  const { opp, company } = row;
  const [reqs, guarantees, tasks, settings] = await Promise.all([
    db
      .select({
        label: schema.opportunityRequirements.label,
        documentId: schema.opportunityRequirements.documentId,
        title: schema.complianceDocuments.title,
        referenceNumber: schema.complianceDocuments.referenceNumber,
        expiryDate: schema.complianceDocuments.expiryDate,
        archivedAt: schema.complianceDocuments.archivedAt,
      })
      .from(schema.opportunityRequirements)
      .leftJoin(schema.complianceDocuments, eq(schema.complianceDocuments.id, schema.opportunityRequirements.documentId))
      .where(eq(schema.opportunityRequirements.opportunityId, id))
      .orderBy(asc(schema.opportunityRequirements.createdAt)),
    db.select().from(schema.guarantees).where(eq(schema.guarantees.opportunityId, id)),
    db.select().from(schema.tasks).where(eq(schema.tasks.opportunityId, id)).orderBy(asc(schema.tasks.done)),
    getSettings(),
  ]);
  const today = todayIn();

  return (
    <div className="mx-auto max-w-3xl bg-white p-6 text-sm text-slate-900 print:p-0">
      <div className="mb-4 flex items-center justify-between gap-3 print:hidden">
        <Link href={`/opportunities/${opp.id}`} className="text-slate-500 hover:underline">← Back to bid</Link>
        <PrintButton />
      </div>
      <header className="border-b-2 border-navy-900 pb-3">
        <p className="text-xs uppercase tracking-wide text-slate-500">{settings.orgName} · Bid pack checklist</p>
        <h1 className="mt-1 text-xl font-semibold">{opp.title}</h1>
        <p className="mt-1">
          Bidder: <strong>{company.name}</strong>{company.rcNumber ? ` (RC ${company.rcNumber})` : ""} · Buyer: <strong>{opp.buyer}</strong>
          {opp.referenceNumber ? ` · Ref ${opp.referenceNumber}` : ""}
        </p>
        <p className="mt-1">
          Deadline: <strong>{formatDateTime(opp.submissionDeadline)}</strong>
          {opp.location ? ` · Submit at: ${opp.location}` : ""}
          {opp.bidOpeningAt ? ` · Opening: ${formatDateTime(opp.bidOpeningAt)}` : ""}
        </p>
        <p className="mt-1">Bid price: <strong>{formatNaira(opp.bidPriceKobo)}</strong>{opp.bidValidityDays ? ` · Validity ${opp.bidValidityDays} days` : ""}</p>
      </header>

      <h2 className="mt-5 font-semibold">Documents to include</h2>
      <table className="mt-2 w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-slate-300 text-xs text-slate-500">
            <th className="w-8 py-1.5">✓</th><th className="py-1.5">Requirement</th><th className="py-1.5">Document / ref</th><th className="py-1.5">Expires</th><th className="py-1.5">Status</th>
          </tr>
        </thead>
        <tbody>
          {reqs.map((r, i) => {
            const state = requirementState(r.documentId ? { expiryDate: r.expiryDate, archived: r.archivedAt !== null } : null, today, opp.submissionDeadline);
            return (
              <tr key={i} className="border-b border-slate-200 align-top">
                <td className="py-1.5"><span className="inline-block size-4 border border-slate-500" aria-hidden /></td>
                <td className="py-1.5 font-medium">{r.label}</td>
                <td className="py-1.5">{r.title ?? "—"}{r.referenceNumber ? ` · ${r.referenceNumber}` : ""}</td>
                <td className="py-1.5">{formatDate(r.expiryDate)}</td>
                <td className={`py-1.5 ${state === "ready" ? "" : "font-semibold text-red-700"}`}>{REQUIREMENT_LABELS[state]}</td>
              </tr>
            );
          })}
          {reqs.length === 0 ? <tr><td colSpan={5} className="py-2 text-slate-500">No requirements listed.</td></tr> : null}
        </tbody>
      </table>

      <h2 className="mt-5 font-semibold">Guarantees</h2>
      {guarantees.length === 0 ? (
        <p className="mt-1 text-slate-500">None recorded.</p>
      ) : (
        <ul className="mt-1 list-inside list-disc">
          {guarantees.map((g) => (
            <li key={g.id}>{GUARANTEE_LABELS[g.kind]}: {formatNaira(g.amountKobo)} from {g.issuer}{g.reference ? ` (${g.reference})` : ""}{g.expiryDate ? `, expires ${formatDate(g.expiryDate)}` : ""}</li>
          ))}
        </ul>
      )}

      <h2 className="mt-5 font-semibold">Before sealing the envelope</h2>
      <ul className="mt-1 space-y-1">
        {[
          "Bid form / form of tender signed and stamped on every required page",
          "Priced bill of quantities / price schedule matches the bid price above",
          "Technical and financial bids sealed separately if the tender asks for it",
          "Envelopes marked with the tender reference and 'Do not open before…'",
          "Original and copies counted as the bidding document requires",
          "Receipt for tender fee attached",
          ...tasks.map((t) => `${t.title}${t.done ? " (done)" : ""}`),
        ].map((item) => (
          <li key={item} className="flex gap-2"><span className="mt-0.5 inline-block size-4 shrink-0 border border-slate-500" aria-hidden />{item}</li>
        ))}
      </ul>

      <footer className="mt-8 grid grid-cols-2 gap-8 text-xs text-slate-600">
        <div className="border-t border-slate-400 pt-1">Prepared by / date</div>
        <div className="border-t border-slate-400 pt-1">Checked & approved by / date</div>
      </footer>
      <p className="mt-4 text-xs text-slate-400">Printed {formatDate(today)}. Check every requirement against the bidding document itself.</p>
    </div>
  );
}
