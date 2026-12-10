import {
  getDaysUntilExpiry,
  groupDocumentsByExpiry,
  type DocumentExpiryBucketId,
  type ExpiryTrackedDocument,
} from "compliance-rules"

/**
 * Build the one summary email: subject, HTML body, plain-text body and the
 * per-window counts. Document data comes from the shared expiry rules, so the
 * app and the alert job always agree on the windows.
 */

export type ExpiryCounts = {
  expired: number
  within7: number
  within14: number
  within30: number
  total: number
}

export type ExpirySummaryGroup = {
  id: DocumentExpiryBucketId
  heading: string
  documents: ExpiryTrackedDocument[]
}

export type ExpirySummary = {
  subject: string
  html: string
  plainText: string
  groups: ExpirySummaryGroup[]
  counts: ExpiryCounts
  hasDocuments: boolean
}

export type ExpirySummaryContext = {
  today: Date
  appUrl: string
}

const groupHeadings: Record<DocumentExpiryBucketId, string> = {
  expired: "Expired",
  "within-7": "Expiring within 7 days",
  "within-14": "Expiring within 14 days",
  "within-30": "Expiring within 30 days",
}

export function describeDaysLeft(expiryDate: string, today: Date): string {
  const daysUntilExpiry = getDaysUntilExpiry(expiryDate, today)

  if (daysUntilExpiry < 0) {
    const overdueDays = Math.abs(daysUntilExpiry)

    return overdueDays === 1 ? "1 day overdue" : `${overdueDays} days overdue`
  }

  if (daysUntilExpiry === 0) {
    return "Expires today"
  }

  return daysUntilExpiry === 1 ? "1 day left" : `${daysUntilExpiry} days left`
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function shouldShowDocumentType(
  document: ExpiryTrackedDocument
): boolean {
  return (
    document.documentType.trim().toLowerCase() !==
    document.documentName.trim().toLowerCase()
  )
}

function sortByExpiry(
  left: ExpiryTrackedDocument,
  right: ExpiryTrackedDocument
): number {
  const byExpiry = (left.expiryDate ?? "").localeCompare(
    right.expiryDate ?? ""
  )

  return byExpiry !== 0
    ? byExpiry
    : left.documentName.localeCompare(right.documentName)
}

function toCounts(
  groups: readonly { id: DocumentExpiryBucketId; documents: readonly unknown[] }[]
): ExpiryCounts {
  const countFor = (id: DocumentExpiryBucketId) =>
    groups.find((group) => group.id === id)?.documents.length ?? 0
  const expired = countFor("expired")
  const within7 = countFor("within-7")
  const within14 = countFor("within-14")
  const within30 = countFor("within-30")

  return {
    expired,
    within7,
    within14,
    within30,
    total: expired + within7 + within14 + within30,
  }
}

function buildSubject(counts: ExpiryCounts): string {
  const expiringSoon = counts.within7 + counts.within14 + counts.within30

  if (counts.total === 0) {
    return "Eldov BidOS: no compliance documents expiring"
  }

  return `Eldov BidOS: ${counts.expired} expired, ${expiringSoon} expiring within 30 days`
}

function renderHtml(
  groups: readonly ExpirySummaryGroup[],
  counts: ExpiryCounts,
  context: ExpirySummaryContext
): string {
  const complianceUrl = `${context.appUrl}/compliance`
  const generatedDate = context.today.toISOString().slice(0, 10)
  const intro =
    counts.total === 0
      ? "No compliance document is expired or expiring within 30 days."
      : `${counts.expired} expired and ${
          counts.within7 + counts.within14 + counts.within30
        } expiring within 30 days.`

  const sections = groups
    .filter((group) => group.documents.length > 0)
    .map((group) => {
      const rows = group.documents
        .map((document) => {
          const expiryDate = document.expiryDate ?? ""
          // Show the type only when it adds information. Many documents use
          // the same text for name and type, so the merged cell shows it once.
          const typeLine = shouldShowDocumentType(document)
            ? `<div style="font-size:12px;color:#6b7280;">${escapeHtml(
                document.documentType
              )}</div>`
            : ""

          return [
            "<tr>",
            `<td style="padding:6px 10px;border-bottom:1px solid #e5e7eb;">${escapeHtml(
              document.documentName
            )}${typeLine}</td>`,
            `<td style="padding:6px 10px;border-bottom:1px solid #e5e7eb;">${escapeHtml(
              expiryDate
            )}</td>`,
            `<td style="padding:6px 10px;border-bottom:1px solid #e5e7eb;">${escapeHtml(
              describeDaysLeft(expiryDate, context.today)
            )}</td>`,
            "</tr>",
          ].join("")
        })
        .join("")

      return [
        `<h2 style="font-size:16px;margin:24px 0 8px;">${escapeHtml(
          group.heading
        )} (${group.documents.length})</h2>`,
        '<table style="border-collapse:collapse;width:100%;font-size:14px;">',
        "<thead><tr>",
        '<th align="left" style="padding:6px 10px;border-bottom:2px solid #d1d5db;">Document</th>',
        '<th align="left" style="padding:6px 10px;border-bottom:2px solid #d1d5db;">Expiry date</th>',
        '<th align="left" style="padding:6px 10px;border-bottom:2px solid #d1d5db;">Days left</th>',
        "</tr></thead>",
        `<tbody>${rows}</tbody>`,
        "</table>",
      ].join("")
    })
    .join("")

  return [
    "<!doctype html>",
    '<html lang="en">',
    "<body style=\"font-family:Arial,Helvetica,sans-serif;color:#111827;max-width:720px;margin:0 auto;padding:24px;\">",
    '<h1 style="font-size:20px;margin:0 0 8px;">Compliance document expiry summary</h1>',
    `<p style="font-size:14px;color:#374151;">Generated ${escapeHtml(
      generatedDate
    )} (UTC). ${escapeHtml(intro)}</p>`,
    sections,
    `<p style="margin-top:24px;font-size:14px;"><a href="${escapeHtml(
      complianceUrl
    )}">Open the compliance vault</a></p>`,
    "</body>",
    "</html>",
  ].join("")
}

function renderPlainText(
  groups: readonly ExpirySummaryGroup[],
  counts: ExpiryCounts,
  context: ExpirySummaryContext
): string {
  const complianceUrl = `${context.appUrl}/compliance`
  const generatedDate = context.today.toISOString().slice(0, 10)
  const lines: string[] = [
    "Eldov BidOS compliance document expiry summary",
    `Generated ${generatedDate} (UTC).`,
    "",
  ]

  if (counts.total === 0) {
    lines.push("No compliance document is expired or expiring within 30 days.")
  } else {
    lines.push(
      `${counts.expired} expired and ${
        counts.within7 + counts.within14 + counts.within30
      } expiring within 30 days.`
    )
  }

  for (const group of groups) {
    if (group.documents.length === 0) {
      continue
    }

    lines.push("", `${group.heading.toUpperCase()} (${group.documents.length})`)

    for (const document of group.documents) {
      const expiryDate = document.expiryDate ?? ""
      const documentLabel = shouldShowDocumentType(document)
        ? `${document.documentName} (${document.documentType})`
        : document.documentName

      lines.push(
        `- ${documentLabel} | ${expiryDate} | ${describeDaysLeft(
          expiryDate,
          context.today
        )}`
      )
    }
  }

  lines.push("", `Open the compliance vault: ${complianceUrl}`)

  return lines.join("\n")
}

export function buildExpirySummary(
  documents: readonly ExpiryTrackedDocument[],
  context: ExpirySummaryContext
): ExpirySummary {
  const groups = groupDocumentsByExpiry(documents, context.today).map(
    (group) => ({
      id: group.id,
      heading: groupHeadings[group.id],
      documents: [...group.documents].sort(sortByExpiry),
    })
  )
  const counts = toCounts(groups)

  return {
    subject: buildSubject(counts),
    html: renderHtml(groups, counts, context),
    plainText: renderPlainText(groups, counts, context),
    groups,
    counts,
    hasDocuments: counts.total > 0,
  }
}
