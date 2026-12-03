// Money calculations. All amounts are kobo (bigint).

const ZERO = BigInt(0);

export interface BidCostSummary {
  supplierCost: bigint;
  expenses: bigint;
  totalCost: bigint;
  bidPrice: bigint | null;
  margin: bigint | null;
  /** Margin as a percentage of the bid price, one decimal place. */
  marginPercent: number | null;
}

export function bidCostSummary(input: {
  bidPrice: bigint | null;
  tenderFee: bigint | null;
  selectedQuotes: bigint[];
  expenses: bigint[];
}): BidCostSummary {
  const supplierCost = input.selectedQuotes.reduce((a, b) => a + b, ZERO);
  const expenses = input.expenses.reduce((a, b) => a + b, ZERO) + (input.tenderFee ?? ZERO);
  const totalCost = supplierCost + expenses;
  if (input.bidPrice === null) {
    return { supplierCost, expenses, totalCost, bidPrice: null, margin: null, marginPercent: null };
  }
  const margin = input.bidPrice - totalCost;
  const marginPercent =
    input.bidPrice > ZERO ? Number((margin * BigInt(1000)) / input.bidPrice) / 10 : null;
  return { supplierCost, expenses, totalCost, bidPrice: input.bidPrice, margin, marginPercent };
}

export interface ContractMoney {
  contractSum: bigint;
  invoiced: bigint;
  paid: bigint;
  /** Invoiced but not yet paid. */
  outstanding: bigint;
  /** Contract sum not yet invoiced. */
  remainingToInvoice: bigint;
  /** Retention the client is expected to hold back from what's been invoiced. */
  retentionHeld: bigint;
  mobilization: bigint | null;
}

export function contractMoney(input: {
  contractSum: bigint;
  retentionPercent: number | null;
  mobilizationPercent: number | null;
  invoices: { amount: bigint; paidAmount: bigint | null; status: "submitted" | "certified" | "paid" }[];
}): ContractMoney {
  const invoiced = input.invoices.reduce((a, i) => a + i.amount, ZERO);
  const paid = input.invoices.reduce((a, i) => a + (i.status === "paid" ? (i.paidAmount ?? i.amount) : ZERO), ZERO);
  const outstanding = input.invoices
    .filter((i) => i.status !== "paid")
    .reduce((a, i) => a + i.amount, ZERO);
  const pct = (p: number | null) => (p === null ? null : (input.contractSum * BigInt(p)) / BigInt(100));
  return {
    contractSum: input.contractSum,
    invoiced,
    paid,
    outstanding,
    remainingToInvoice: input.contractSum > invoiced ? input.contractSum - invoiced : ZERO,
    retentionHeld: input.retentionPercent ? (invoiced * BigInt(input.retentionPercent)) / BigInt(100) : ZERO,
    mobilization: pct(input.mobilizationPercent),
  };
}

/** Last day a bid stays valid: submission deadline + validity days. */
export function bidValidUntil(deadline: Date | null, validityDays: number | null): Date | null {
  if (!deadline || !validityDays) return null;
  return new Date(deadline.getTime() + validityDays * 24 * 60 * 60 * 1000);
}
