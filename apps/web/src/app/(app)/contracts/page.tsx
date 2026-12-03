import type { Metadata } from "next";
import { desc, eq, inArray } from "drizzle-orm";
import Link from "next/link";
import { Badge, Card, EmptyState, PageHeader, Table, Td, Th } from "@/components/ui";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/auth/dal";
import { formatDate } from "@/lib/dates";
import { contractMoney } from "@/lib/finance";
import { formatNaira } from "@/lib/money";
import { CONTRACT_STATUS_LABEL, CONTRACT_STATUS_TONE } from "@/lib/procurement";

export const metadata: Metadata = { title: "Contracts" };


export default async function ContractsPage() {
  await requireUser();
  const db = getDb();
  const rows = await db
    .select({
      id: schema.contracts.id,
      contractNumber: schema.contracts.contractNumber,
      contractSumKobo: schema.contracts.contractSumKobo,
      retentionPercent: schema.contracts.retentionPercent,
      mobilizationPercent: schema.contracts.mobilizationPercent,
      completionDate: schema.contracts.completionDate,
      status: schema.contracts.status,
      title: schema.opportunities.title,
      buyer: schema.opportunities.buyer,
      companyName: schema.companies.name,
    })
    .from(schema.contracts)
    .innerJoin(schema.opportunities, eq(schema.opportunities.id, schema.contracts.opportunityId))
    .innerJoin(schema.companies, eq(schema.companies.id, schema.opportunities.companyId))
    .orderBy(desc(schema.contracts.createdAt));
  const invoices = rows.length
    ? await db.select().from(schema.invoices).where(inArray(schema.invoices.contractId, rows.map((r) => r.id)))
    : [];
  const withMoney = rows.map((r) => ({
    ...r,
    money: contractMoney({
      contractSum: r.contractSumKobo,
      retentionPercent: r.retentionPercent,
      mobilizationPercent: r.mobilizationPercent,
      invoices: invoices.filter((i) => i.contractId === r.id).map((i) => ({ amount: i.amountKobo, paidAmount: i.paidAmountKobo, status: i.status })),
    }),
  }));

  return (
    <>
      <PageHeader title="Contracts" description="Awarded jobs: milestones, invoices, payments and retention." />
      <Card>
        {withMoney.length === 0 ? (
          <EmptyState title="No contracts yet" description="When a bid is awarded, open it and choose Create contract." />
        ) : (
          <>
            <ul className="divide-y divide-slate-100 md:hidden">
              {withMoney.map((r) => (
                <li key={r.id} className="p-4">
                  <Link href={`/contracts/${r.id}`} className="font-medium text-slate-900 hover:underline">{r.title}</Link>
                  <p className="text-xs text-slate-500">{r.companyName} → {r.buyer}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <Badge tone={CONTRACT_STATUS_TONE[r.status]}>{CONTRACT_STATUS_LABEL[r.status]}</Badge>
                    <span>{formatNaira(r.contractSumKobo)}</span>
                    <span className="text-slate-500">Paid {formatNaira(r.money.paid)}</span>
                    {r.money.outstanding > BigInt(0) ? <span className="text-amber-700">Owed {formatNaira(r.money.outstanding)}</span> : null}
                  </div>
                </li>
              ))}
            </ul>
            <div className="hidden md:block">
              <Table>
                <thead>
                  <tr>
                    <Th>Contract</Th>
                    <Th>Company</Th>
                    <Th>Status</Th>
                    <Th className="text-right">Contract sum</Th>
                    <Th className="text-right">Paid</Th>
                    <Th className="text-right">Owed to you</Th>
                    <Th>Completion</Th>
                  </tr>
                </thead>
                <tbody>
                  {withMoney.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <Td>
                        <Link href={`/contracts/${r.id}`} className="font-medium text-slate-900 hover:underline">{r.title}</Link>
                        <div className="text-xs text-slate-500">{r.buyer}{r.contractNumber ? ` · ${r.contractNumber}` : ""}</div>
                      </Td>
                      <Td>{r.companyName}</Td>
                      <Td><Badge tone={CONTRACT_STATUS_TONE[r.status]}>{CONTRACT_STATUS_LABEL[r.status]}</Badge></Td>
                      <Td className="text-right tabular-nums">{formatNaira(r.contractSumKobo)}</Td>
                      <Td className="text-right tabular-nums">{formatNaira(r.money.paid)}</Td>
                      <Td className={`text-right tabular-nums ${r.money.outstanding > BigInt(0) ? "text-amber-700" : ""}`}>{formatNaira(r.money.outstanding)}</Td>
                      <Td>{formatDate(r.completionDate)}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </>
        )}
      </Card>
    </>
  );
}
