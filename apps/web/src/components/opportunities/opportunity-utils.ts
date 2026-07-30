import type {
  CurrencyCode,
  DeadlineStatus,
  Opportunity,
  OpportunityStage,
} from "@/lib/mock-data"

export const dateFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "2-digit",
  month: "short",
  year: "numeric",
})

const compactNumberFormatter = new Intl.NumberFormat("en-NG", {
  maximumFractionDigits: 1,
})

export const stageStyles: Record<OpportunityStage, string> = {
  Intake: "border-slate-200 bg-slate-50 text-slate-700",
  "Intake Review": "border-amber-200 bg-amber-50 text-amber-800",
  Assessment: "border-blue-200 bg-blue-50 text-blue-800",
  Preparation: "border-emerald-200 bg-emerald-50 text-emerald-800",
  Qualification: "border-slate-200 bg-slate-50 text-slate-700",
  "Compliance Pack": "border-amber-200 bg-amber-50 text-amber-800",
  "Technical Review": "border-blue-200 bg-blue-50 text-blue-800",
  "Pricing Review": "border-violet-200 bg-violet-50 text-violet-800",
  "Awaiting Approval": "border-emerald-200 bg-emerald-50 text-emerald-800",
  "Ready to Submit": "border-emerald-300 bg-emerald-50 text-emerald-800",
  "On Hold": "border-zinc-300 bg-zinc-100 text-zinc-700",
  Declined: "border-red-200 bg-red-50 text-red-700",
  Submitted: "border-zinc-200 bg-zinc-50 text-zinc-700",
}

export const deadlineStyles: Record<DeadlineStatus, string> = {
  Overdue: "border-red-200 bg-red-50 text-red-700",
  Urgent: "border-amber-200 bg-amber-50 text-amber-800",
  "This Week": "border-yellow-200 bg-yellow-50 text-yellow-800",
  Upcoming: "border-zinc-200 bg-zinc-50 text-zinc-700",
  Submitted: "border-emerald-200 bg-emerald-50 text-emerald-800",
}

export function parseDate(date: string) {
  return new Date(`${date}T00:00:00`)
}

export function getToday() {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return today
}

export function getDaysUntil(date: string, today = getToday()) {
  const deadline = parseDate(date)
  const millisecondsPerDay = 1000 * 60 * 60 * 24

  return Math.ceil(
    (deadline.getTime() - today.getTime()) / millisecondsPerDay
  )
}

export function getDeadlineStatus(
  opportunity: Pick<Opportunity, "deadline" | "stage">,
  today = getToday()
): DeadlineStatus {
  if (opportunity.stage === "Submitted") {
    return "Submitted"
  }

  if (!opportunity.deadline) {
    return "Upcoming"
  }

  const daysUntil = getDaysUntil(opportunity.deadline, today)

  if (daysUntil < 0) {
    return "Overdue"
  }

  if (daysUntil <= 3) {
    return "Urgent"
  }

  if (daysUntil <= 7) {
    return "This Week"
  }

  return "Upcoming"
}

export function getDeadlineHelper(
  opportunity: Pick<Opportunity, "deadline" | "stage">,
  today = getToday()
) {
  if (opportunity.stage === "Submitted") {
    return "Submitted"
  }

  if (!opportunity.deadline) {
    return "Deadline pending"
  }

  const daysUntil = getDaysUntil(opportunity.deadline, today)

  if (daysUntil < 0) {
    const overdueDays = Math.abs(daysUntil)
    return `Overdue by ${overdueDays} ${overdueDays === 1 ? "day" : "days"}`
  }

  if (daysUntil === 0) {
    return "Due today"
  }

  return `Due in ${daysUntil} ${daysUntil === 1 ? "day" : "days"}`
}

export function getReadinessClass(readiness: number) {
  if (readiness >= 85) {
    return "bg-emerald-600"
  }

  if (readiness >= 65) {
    return "bg-amber-500"
  }

  return "bg-red-600"
}

export function getOwnerInitials(owner: string) {
  return owner
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

export function formatOpportunityValue(
  estimatedValue: number,
  currency: CurrencyCode
) {
  if (estimatedValue >= 1_000_000_000) {
    return `${currency} ${compactNumberFormatter.format(
      estimatedValue / 1_000_000_000
    )}B`
  }

  if (estimatedValue >= 1_000_000) {
    return `${currency} ${compactNumberFormatter.format(
      estimatedValue / 1_000_000
    )}M`
  }

  return `${currency} ${compactNumberFormatter.format(estimatedValue)}`
}

export function createOpportunityId(title: string) {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48)

  return `opp-${slug || "new"}-${Date.now().toString(36)}`
}
