import { daysBetween } from "./dates";

export type DocumentStatus = "valid" | "expiring" | "expired" | "no_expiry";

export const EXPIRING_SOON_DAYS = 30;

export interface DocumentStatusResult {
  status: DocumentStatus;
  /** Days until expiry (negative when expired); null when the document never expires. */
  daysLeft: number | null;
}

export function getDocumentStatus(
  expiryDate: string | null,
  today: string,
  warnDays: number = EXPIRING_SOON_DAYS,
): DocumentStatusResult {
  if (!expiryDate) return { status: "no_expiry", daysLeft: null };
  const daysLeft = daysBetween(today, expiryDate);
  if (daysLeft < 0) return { status: "expired", daysLeft };
  if (daysLeft <= warnDays) return { status: "expiring", daysLeft };
  return { status: "valid", daysLeft };
}

export const STATUS_LABELS: Record<DocumentStatus, string> = {
  valid: "Valid",
  expiring: "Expiring soon",
  expired: "Expired",
  no_expiry: "No expiry",
};

export function describeDaysLeft(daysLeft: number | null): string {
  if (daysLeft === null) return "Does not expire";
  if (daysLeft < 0) return `Expired ${Math.abs(daysLeft)} day${Math.abs(daysLeft) === 1 ? "" : "s"} ago`;
  if (daysLeft === 0) return "Expires today";
  return `${daysLeft} day${daysLeft === 1 ? "" : "s"} left`;
}

/**
 * Which alert threshold (if any) applies to a date `daysLeft` away.
 * Returns the most urgent threshold the date has reached, so each threshold is
 * alerted at most once. -1 means "already passed", 0 means "today".
 */
export function alertThresholdFor(daysLeft: number, thresholds: readonly number[]): number | null {
  if (daysLeft < 0) return -1;
  const candidates = [...new Set([...thresholds, 0])].filter((t) => t >= 0 && t >= daysLeft);
  if (candidates.length === 0) return null;
  return Math.min(...candidates);
}

/** Common Nigerian procurement compliance documents. Category + usual issuer. */
export const DOCUMENT_TYPES: ReadonlyArray<{ type: string; category: string; issuer: string; expires: boolean }> = [
  { type: "CAC Certificate of Incorporation", category: "Corporate registration", issuer: "Corporate Affairs Commission", expires: false },
  { type: "CAC Status Report", category: "Corporate registration", issuer: "Corporate Affairs Commission", expires: true },
  { type: "Tax Clearance Certificate", category: "Tax and statutory", issuer: "Federal Inland Revenue Service", expires: true },
  { type: "PENCOM Compliance Certificate", category: "Tax and statutory", issuer: "National Pension Commission", expires: true },
  { type: "ITF Compliance Certificate", category: "Tax and statutory", issuer: "Industrial Training Fund", expires: true },
  { type: "NSITF Compliance Certificate", category: "Tax and statutory", issuer: "Nigeria Social Insurance Trust Fund", expires: true },
  { type: "BPP IRR Certificate", category: "Procurement registration", issuer: "Bureau of Public Procurement", expires: true },
  { type: "Audited Financial Statements", category: "Financial capacity", issuer: "External auditors", expires: true },
  { type: "Bank Reference Letter", category: "Financial capacity", issuer: "Bank", expires: true },
  { type: "Sworn Affidavit", category: "Legal declarations", issuer: "High Court Registry", expires: true },
  { type: "Company Profile", category: "Corporate registration", issuer: "Company", expires: false },
  { type: "Insurance Certificate", category: "Insurance", issuer: "Insurer", expires: true },
  { type: "Professional Licence", category: "Professional credentials", issuer: "Professional body", expires: true },
  { type: "Other", category: "Other", issuer: "", expires: true },
];

export const DOCUMENT_CATEGORIES: readonly string[] = [...new Set(DOCUMENT_TYPES.map((d) => d.category))];
