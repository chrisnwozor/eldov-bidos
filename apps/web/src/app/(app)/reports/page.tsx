import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { Card, CardHeader, EmptyState, PageHeader, Table, Td, Th } from "@/components/ui";
import { STAGE_LABELS } from "@/components/status";
import { getDb, schema } from "@/db";
import { opportunityStage } from "@/db/schema";
import { requireUser } from "@/lib/auth/dal";
import { contractMoney } from "@/lib/finance";
import { formatNaira } from "@/lib/money";
import { CATEGORY_LABELS } from "@/lib/procurement";
import { OPEN_STAGES } from "@/lib/queries";

export const metadata: Metadata = { title: "Reports" };

const ZERO = BigInt(0);

function pct(n: number, d: number): string {
  return d === 0 ? "—" : `${Math.round((n / d) * 100)}%`;
}

export default async function ReportsPage({ searchParams }: PageProps<"/reports">) {
  await requireUser();
  const sp = await searchParams;
  const year = typeof sp.year === "string" && /^\d{4}$/.test(sp.year) ? Number(sp.year) : null;
  const db = getDb();
  const [allOpps, companies, contracts, invoices, openings] = await Promise.all([
    db
      .select({
        id: schema.opportunities.id,
        companyId: schema.opportunities.companyId,
        stage: schema.opportunities.stage,
        category: schema.opportunities.category,
        buyer: schema.opportunities.buyer,
        bidPriceKobo: schema.opportunities.bidPriceKobo,
        estimatedValueKobo: schema.opportunities.estimatedValueKobo,
        createdAt: schema.opportunities.createdAt,
      })
      .from(schema.opportunities),
    db.select({ id: schema.companies.id, name: schema.companies.name }).from(schema.companies),
    db
      .select({
        id: schema.contracts.id,
        opportunityId: schema.contracts.opportunityId,
        contractSumKobo: schema.contracts.contractSumKobo,
        retentionPercent: schema.contracts.retentionPercent,
        mobilizationPercent: schema.contracts.mobilizationPercent,
        companyId: schema.opportunities.companyId,
      })
      .from(schema.contracts)
      .innerJoin(schema.opportunities, eq(schema.opportunities.id, schema.contracts.opportunityId)),
    db.select().from(schema.invoices),
    db.select().from(schema.bidOpeningResults),
  ]);

  const years = [...new Set(allOpps.map((o) => o.createdAt.getFullYear()))].sort((a, b) => b - a);
  const opps = year ? allOpps.filter((o) => o.createdAt.getFullYear() === year) : allOpps;
  const oppIds = new Set(opps.map((o) => o.id));
  const yearContracts = contracts.filter((c) => oppIds.has(c.opportunityId));

  const decided = (list: typeof opps) => list.filter((o) => o.stage === "won" || o.stage === "lost");
  const won = opps.filter((o) => o.stage === "won");
  const moneyFor = (list: typeof contracts) =>
    list.reduce(
      (acc, c) => {
        const m = contractMoney({
          contractSum: c.contractSumKobo,
          retentionPercent: c.retentionPercent,
          mobilizationPercent: c.mobilizationPercent,
          invoices: invoices.filter((i) => i.contractId === c.id).map((i) => ({ amount: i.amountKobo, paidAmount: i.paidAmountKobo, status: i.status })),
        });
        return { sum: acc.sum + m.contractSum, paid: acc.paid + m.paid, outstanding: acc.outstanding + m.outstanding, retention: acc.retention + m.retentionHeld };
      },
      { sum: ZERO, paid: ZERO, outstanding: ZERO, retention: ZERO },
    );
  const totals = moneyFor(yearContracts);
  const pipeline = opps
    .filter((o) => OPEN_STAGES.includes(o.stage) || o.stage === "submitted")
    .reduce((a, o) => a + (o.bidPriceKobo ?? o.estimatedValueKobo ?? ZERO), ZERO);

  const byCompany = companies
    .map((c) => {
      const list = opps.filter((o) => o.companyId === c.id);
      const m = moneyFor(yearContracts.filter((k) => k.companyId === c.id));
      return { ...c, bids: list.length, submitted: list.filter((o) => ["submitted", "won", "lost"].includes(o.stage)).length, won: list.filter((o) => o.stage === "won").length, decided: decided(list).length, ...m };
    })
    .filter((c) => c.bids > 0);

  const byBuyer = Object.entries(
    opps.reduce<Record<string, { bids: number; won: number; decided: number }>>((acc, o) => {
      const k = o.buyer;
      acc[k] ??= { bids: 0, won: 0, decided: 0 };
      acc[k].bids++;
      if (o.stage === "won") acc[k].won++;
      if (o.stage === "won" || o.stage === "lost") acc[k].decided++;
      return acc;
    }, {}),
  )
    .sort((a, b) => b[1].bids - a[1].bids)
    .slice(0, 10);

  // How far our price was from the lowest bid at public openings.
  const priceGaps = opps
    .map((o) => {
      const rows = openings.filter((r) => r.opportunityId === o.id && r.priceKobo !== null);
      const us = rows.find((r) => r.isUs);
      if (!us || rows.length < 2) return null;
      const lowest = rows.reduce((a, r) => (r.priceKobo! < a ? r.priceKobo! : a), rows[0].priceKobo!);
      return lowest > ZERO ? Number(((us.priceKobo! - lowest) * BigInt(1000)) / lowest) / 10 : null;
    })
    .filter((g): g is number => g !== null);
  const avgGap = priceGaps.length ? Math.round((priceGaps.reduce((a, b) => a + b, 0) / priceGaps.length) * 10) / 10 : null;

  const stat = (label: string, value: string, hint?: string) => (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold text-slate-900">{value}</p>
      {hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
    </div>
  );

  return (
    <>
      <PageHeader
        title="Reports"
        description="How the bidding is going, per company and per buyer."
        actions={
          <form className="flex items-center gap-2">
            <label htmlFor="year" className="text-sm text-slate-600">Year</label>
            <select id="year" name="year" defaultValue={year ?? ""} className="h-9 rounded-md border border-slate-300 bg-white px-2 text-sm">
              <option value="">All time</option>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
            <button type="submit" className="h-9 rounded-md border border-slate-300 bg-white px-3 text-sm">Show</button>
          </form>
        }
      />
      {opps.length === 0 ? (
        <Card><EmptyState title="Nothing to report yet" description="Reports fill in as you add bids and record outcomes." /></Card>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stat("Bids tracked", String(opps.length), `${won.length} awarded`)}
            {stat("Win rate", pct(won.length, decided(opps).length), "of bids with a result")}
            {stat("Value won", formatNaira(totals.sum), `${yearContracts.length} contract${yearContracts.length === 1 ? "" : "s"}`)}
            {stat("Pipeline", formatNaira(pipeline), "open + submitted bids")}
            {stat("Paid to date", formatNaira(totals.paid))}
            {stat("Owed to you", formatNaira(totals.outstanding), "invoiced, not paid")}
            {stat("Retention held", formatNaira(totals.retention), "release after defects period")}
            {stat("Price vs lowest bid", avgGap === null ? "—" : `${avgGap > 0 ? "+" : ""}${avgGap}%`, avgGap === null ? "record bid opening prices" : `average over ${priceGaps.length} opening${priceGaps.length === 1 ? "" : "s"}`)}
          </div>

          <Card>
            <CardHeader title="By company" />
            <Table compact>
              <thead><tr><Th>Company</Th><Th className="text-right">Bids</Th><Th className="text-right">Submitted</Th><Th className="text-right">Won</Th><Th className="text-right">Win rate</Th><Th className="text-right">Value won</Th><Th className="text-right">Owed</Th></tr></thead>
              <tbody>
                {byCompany.map((c) => (
                  <tr key={c.id}>
                    <Td className="font-medium">{c.name}</Td>
                    <Td className="text-right">{c.bids}</Td>
                    <Td className="text-right">{c.submitted}</Td>
                    <Td className="text-right">{c.won}</Td>
                    <Td className="text-right">{pct(c.won, c.decided)}</Td>
                    <Td className="text-right tabular-nums">{formatNaira(c.sum)}</Td>
                    <Td className="text-right tabular-nums">{formatNaira(c.outstanding)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title="Bids by stage" />
              <ul className="space-y-2 p-4 text-sm">
                {opportunityStage.enumValues.map((s) => {
                  const n = opps.filter((o) => o.stage === s).length;
                  return (
                    <li key={s} className="flex items-center gap-3">
                      <span className="w-28 shrink-0 text-slate-600">{STAGE_LABELS[s]}</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full bg-navy-700" style={{ width: `${(n / opps.length) * 100}%` }} /></span>
                      <span className="w-6 text-right tabular-nums">{n}</span>
                    </li>
                  );
                })}
              </ul>
            </Card>
            <Card>
              <CardHeader title="By category" />
              <ul className="space-y-2 p-4 text-sm">
                {[...Object.keys(CATEGORY_LABELS), null].map((cat) => {
                  const list = opps.filter((o) => o.category === cat);
                  if (list.length === 0) return null;
                  const w = list.filter((o) => o.stage === "won").length;
                  return (
                    <li key={cat ?? "none"} className="flex justify-between">
                      <span className="text-slate-600">{cat ? CATEGORY_LABELS[cat as keyof typeof CATEGORY_LABELS] : "Not set"}</span>
                      <span>{list.length} bids · {w} won · {pct(w, decided(list).length)}</span>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </div>

          <Card>
            <CardHeader title="Top buyers" description="Ministries, agencies and other clients you bid to most." />
            <Table compact>
              <thead><tr><Th>Buyer</Th><Th className="text-right">Bids</Th><Th className="text-right">Won</Th><Th className="text-right">Win rate</Th></tr></thead>
              <tbody>
                {byBuyer.map(([buyer, v]) => (
                  <tr key={buyer}><Td>{buyer}</Td><Td className="text-right">{v.bids}</Td><Td className="text-right">{v.won}</Td><Td className="text-right">{pct(v.won, v.decided)}</Td></tr>
                ))}
              </tbody>
            </Table>
          </Card>
        </div>
      )}
    </>
  );
}
