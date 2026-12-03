import { describe, expect, it } from "vitest";
import { alertThresholdFor, describeDaysLeft, getDocumentStatus } from "../compliance";
import { daysBetween, fromLocalDateTime, isDateKey, todayIn, toLocalDateTime } from "../dates";
import { formatNaira, koboToNairaInput, nairaToKobo } from "../money";
import { requirementState } from "../readiness";

describe("getDocumentStatus", () => {
  const today = "2026-12-03";
  it("treats a missing expiry date as never expiring", () => {
    expect(getDocumentStatus(null, today)).toEqual({ status: "no_expiry", daysLeft: null });
  });
  it("flags expired documents", () => {
    expect(getDocumentStatus("2026-12-02", today)).toEqual({ status: "expired", daysLeft: -1 });
  });
  it("counts the expiry day itself as expiring, not expired", () => {
    expect(getDocumentStatus("2026-12-03", today)).toEqual({ status: "expiring", daysLeft: 0 });
  });
  it("uses a 30-day warning window", () => {
    expect(getDocumentStatus("2027-01-02", today).status).toBe("expiring");
    expect(getDocumentStatus("2027-01-03", today).status).toBe("valid");
  });
});

describe("alertThresholdFor", () => {
  const thresholds = [30, 14, 7, 1];
  it("returns null when no threshold has been reached", () => {
    expect(alertThresholdFor(45, thresholds)).toBeNull();
  });
  it("picks the most urgent threshold reached", () => {
    expect(alertThresholdFor(30, thresholds)).toBe(30);
    expect(alertThresholdFor(20, thresholds)).toBe(30);
    expect(alertThresholdFor(10, thresholds)).toBe(14);
    expect(alertThresholdFor(1, thresholds)).toBe(1);
  });
  it("has a separate threshold for the day itself and after", () => {
    expect(alertThresholdFor(0, thresholds)).toBe(0);
    expect(alertThresholdFor(-5, thresholds)).toBe(-1);
  });
});

describe("dates", () => {
  it("counts days across month and year ends", () => {
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
    expect(daysBetween("2027-03-01", "2027-02-28")).toBe(-1);
  });
  it("validates calendar dates", () => {
    expect(isDateKey("2027-02-28")).toBe(true);
    expect(isDateKey("2027-02-30")).toBe(false);
    expect(isDateKey("28/02/2027")).toBe(false);
  });
  it("uses Lagos time for today", () => {
    // 23:30 UTC on 3 Dec is already 4 Dec in Lagos (UTC+1).
    expect(todayIn("Africa/Lagos", new Date("2026-12-03T23:30:00Z"))).toBe("2026-12-04");
  });
  it("round-trips datetime-local values in Lagos time", () => {
    const d = fromLocalDateTime("2026-12-08T11:00", "Africa/Lagos");
    expect(d.toISOString()).toBe("2026-12-08T10:00:00.000Z");
    expect(toLocalDateTime(d, "Africa/Lagos")).toBe("2026-12-08T11:00");
  });
  it("describes days left in words", () => {
    expect(describeDaysLeft(0)).toBe("Expires today");
    expect(describeDaysLeft(1)).toBe("1 day left");
    expect(describeDaysLeft(-3)).toBe("Expired 3 days ago");
  });
});

describe("money", () => {
  it("parses naira into kobo without floating point errors", () => {
    expect(nairaToKobo("12,500,000.50")).toBe(BigInt(1_250_000_050));
    expect(nairaToKobo("₦0.1")).toBe(BigInt(10));
    expect(nairaToKobo("")).toBeNull();
    expect(() => nairaToKobo("12.345")).toThrow();
    expect(() => nairaToKobo("abc")).toThrow();
  });
  it("formats kobo as naira", () => {
    expect(formatNaira(BigInt(4_850_000_000))).toBe("₦48,500,000");
    expect(formatNaira(BigInt(1_250_000_050))).toBe("₦12,500,000.50");
    expect(koboToNairaInput(BigInt(1_250_000_005))).toBe("12500000.05");
  });
});

describe("requirementState", () => {
  const today = "2026-12-03";
  const deadline = new Date("2026-12-20T11:00:00Z");
  it("is missing when nothing is linked or the document was archived", () => {
    expect(requirementState(null, today, deadline)).toBe("missing");
    expect(requirementState({ expiryDate: null, archived: true }, today, deadline)).toBe("missing");
  });
  it("is expired when the linked document has expired", () => {
    expect(requirementState({ expiryDate: "2026-11-27", archived: false }, today, deadline)).toBe("expired");
  });
  it("warns when the document lapses before the submission deadline", () => {
    expect(requirementState({ expiryDate: "2026-12-15", archived: false }, today, deadline)).toBe("expires_before_deadline");
  });
  it("is ready when valid through the deadline", () => {
    expect(requirementState({ expiryDate: "2026-12-20", archived: false }, today, deadline)).toBe("ready");
    expect(requirementState({ expiryDate: null, archived: false }, today, deadline)).toBe("ready");
  });
});
