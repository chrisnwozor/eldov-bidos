// Vocabulary of Nigerian public procurement (Public Procurement Act 2007 and
// BPP standard bidding documents), used across forms and labels.
import type { GuaranteeKind, InvoiceStatus } from "@/db/schema";

export const CATEGORIES = ["goods", "works", "services", "consultancy"] as const;
export const CATEGORY_LABELS: Record<(typeof CATEGORIES)[number], string> = {
  goods: "Goods",
  works: "Works",
  services: "Non-consultancy services",
  consultancy: "Consultancy",
};

export const METHODS = [
  "Open competitive bidding",
  "Selective / restricted tendering",
  "Request for quotation",
  "Two-stage bidding",
  "Direct procurement",
  "Emergency procurement",
] as const;

export const SUBMISSION_METHODS = ["Hand delivery (tender box)", "Courier", "E-procurement portal", "Email"] as const;

export const GUARANTEE_LABELS: Record<GuaranteeKind, string> = {
  bid_security: "Bid security",
  performance_bond: "Performance bond",
  advance_payment: "Advance payment guarantee",
};

export const GUARANTEE_HELP: Record<GuaranteeKind, string> = {
  bid_security: "Submitted with the bid. Often around 2% of the bid price; returned after award.",
  performance_bond: "Given after award, commonly 10% of the contract sum.",
  advance_payment: "Backs the mobilisation (advance) payment.",
};

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  submitted: "Submitted",
  certified: "Certified",
  paid: "Paid",
};

export const CONTRACT_STATUS_TONE = { active: "blue", completed: "green", terminated: "red" } as const;
export const CONTRACT_STATUS_LABEL = { active: "Active", completed: "Completed", terminated: "Terminated" } as const;
