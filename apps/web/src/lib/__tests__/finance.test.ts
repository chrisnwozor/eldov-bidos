import { describe, expect, it } from "vitest";
import { addDays } from "../dates";
import { bidCostSummary, bidValidUntil, contractMoney } from "../finance";

const n = (naira: number) => BigInt(naira * 100);

describe("bidCostSummary", () => {
  it("adds selected quotes, expenses and the tender fee, then works out the margin", () => {
    const s = bidCostSummary({ bidPrice: n(1_000_000), tenderFee: n(25_000), selectedQuotes: [n(700_000), n(100_000)], expenses: [n(25_000)] });
    expect(s.supplierCost).toBe(n(800_000));
    expect(s.expenses).toBe(n(50_000));
    expect(s.margin).toBe(n(150_000));
    expect(s.marginPercent).toBe(15);
  });
  it("shows a negative margin when costs exceed the bid price", () => {
    const s = bidCostSummary({ bidPrice: n(100), tenderFee: null, selectedQuotes: [n(120)], expenses: [] });
    expect(s.margin).toBe(n(-20));
    expect(s.marginPercent).toBe(-20);
  });
  it("has no margin without a bid price", () => {
    const s = bidCostSummary({ bidPrice: null, tenderFee: null, selectedQuotes: [n(5)], expenses: [] });
    expect(s.margin).toBeNull();
    expect(s.totalCost).toBe(n(5));
  });
});

describe("contractMoney", () => {
  it("separates paid, outstanding, retention and what's left to invoice", () => {
    const m = contractMoney({
      contractSum: n(1_000_000),
      retentionPercent: 5,
      mobilizationPercent: 15,
      invoices: [
        { amount: n(150_000), paidAmount: n(150_000), status: "paid" },
        { amount: n(300_000), paidAmount: null, status: "certified" },
      ],
    });
    expect(m.invoiced).toBe(n(450_000));
    expect(m.paid).toBe(n(150_000));
    expect(m.outstanding).toBe(n(300_000));
    expect(m.remainingToInvoice).toBe(n(550_000));
    expect(m.retentionHeld).toBe(n(22_500));
    expect(m.mobilization).toBe(n(150_000));
  });
  it("counts a part payment at the amount actually received", () => {
    const m = contractMoney({ contractSum: n(100), retentionPercent: null, mobilizationPercent: null, invoices: [{ amount: n(100), paidAmount: n(95), status: "paid" }] });
    expect(m.paid).toBe(n(95));
    expect(m.outstanding).toBe(BigInt(0));
    expect(m.mobilization).toBeNull();
  });
});

describe("dates and validity", () => {
  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("bid validity runs from the deadline", () => {
    const d = new Date("2026-01-01T10:00:00Z");
    expect(bidValidUntil(d, 90)?.toISOString()).toBe("2026-04-01T10:00:00.000Z");
    expect(bidValidUntil(null, 90)).toBeNull();
  });
});
