import { getDocumentStatus } from "./compliance";
import { APP_TIME_ZONE, dateKeyIn } from "./dates";

export type RequirementState = "ready" | "missing" | "expired" | "expires_before_deadline";

/**
 * Whether a bid requirement is covered by a valid document.
 * A document that is valid today but expires before the submission deadline is flagged too.
 */
export function requirementState(
  linked: { expiryDate: string | null; archived: boolean } | null,
  today: string,
  deadline: Date | null,
): RequirementState {
  if (!linked || linked.archived) return "missing";
  const { status } = getDocumentStatus(linked.expiryDate, today);
  if (status === "expired") return "expired";
  if (deadline && linked.expiryDate && linked.expiryDate < dateKeyIn(deadline, APP_TIME_ZONE)) {
    return "expires_before_deadline";
  }
  return "ready";
}

export const REQUIREMENT_LABELS: Record<RequirementState, string> = {
  ready: "Ready",
  missing: "Missing",
  expired: "Expired",
  expires_before_deadline: "Expires before deadline",
};

/** Typical eligibility requirements in Nigerian public tenders, mapped to vault document types. */
export const STANDARD_REQUIREMENTS: ReadonlyArray<{ label: string; docType: string }> = [
  { label: "CAC Certificate of Incorporation", docType: "CAC Certificate of Incorporation" },
  { label: "Tax Clearance Certificate (last 3 years)", docType: "Tax Clearance Certificate" },
  { label: "PENCOM Compliance Certificate", docType: "PENCOM Compliance Certificate" },
  { label: "ITF Compliance Certificate", docType: "ITF Compliance Certificate" },
  { label: "NSITF Compliance Certificate", docType: "NSITF Compliance Certificate" },
  { label: "BPP Interim Registration Report (IRR)", docType: "BPP IRR Certificate" },
  { label: "Audited accounts (last 3 years)", docType: "Audited Financial Statements" },
  { label: "Sworn affidavit", docType: "Sworn Affidavit" },
];
