import type { OpportunityStage } from "@/db/schema";
import { describeDaysLeft, STATUS_LABELS, type DocumentStatus } from "@/lib/compliance";
import { Badge, type BadgeTone } from "./ui";

const DOC_TONES: Record<DocumentStatus, BadgeTone> = {
  valid: "green",
  expiring: "amber",
  expired: "red",
  no_expiry: "gray",
};

export function DocumentStatusBadge({ status }: { status: DocumentStatus }) {
  return <Badge tone={DOC_TONES[status]}>{STATUS_LABELS[status]}</Badge>;
}

export function DaysLeft({ status, daysLeft }: { status: DocumentStatus; daysLeft: number | null }) {
  const color =
    status === "expired" ? "text-red-700" : status === "expiring" ? "text-amber-700" : "text-slate-500";
  return <span className={`text-xs ${color}`}>{describeDaysLeft(daysLeft)}</span>;
}

export const STAGE_LABELS: Record<OpportunityStage, string> = {
  identified: "Identified",
  preparing: "Preparing bid",
  submitted: "Submitted",
  won: "Won",
  lost: "Lost",
  cancelled: "Cancelled",
};

const STAGE_TONES: Record<OpportunityStage, BadgeTone> = {
  identified: "gray",
  preparing: "blue",
  submitted: "navy",
  won: "green",
  lost: "red",
  cancelled: "gray",
};

export function StageBadge({ stage }: { stage: OpportunityStage }) {
  return <Badge tone={STAGE_TONES[stage]}>{STAGE_LABELS[stage]}</Badge>;
}

export function DeadlineText({ daysLeft, closed }: { daysLeft: number | null; closed: boolean }) {
  if (daysLeft === null) return <span className="text-xs text-slate-500">No deadline</span>;
  if (closed) return <span className="text-xs text-slate-500">Closed</span>;
  if (daysLeft < 0) return <span className="text-xs text-red-700">Deadline passed</span>;
  if (daysLeft === 0) return <span className="text-xs font-medium text-red-700">Closes today</span>;
  const color = daysLeft <= 3 ? "text-red-700" : daysLeft <= 7 ? "text-amber-700" : "text-slate-500";
  return <span className={`text-xs ${color}`}>Closes in {daysLeft} day{daysLeft === 1 ? "" : "s"}</span>;
}
