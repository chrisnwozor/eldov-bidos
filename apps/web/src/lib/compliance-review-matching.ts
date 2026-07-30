import type {
  ComplianceDocumentCategory,
  ComplianceDocumentRecord,
  ComplianceDocumentStatus,
  ComplianceDocumentType,
} from "@/lib/demo-compliance-store"
import {
  getComplianceDocumentStatus,
  getDaysUntilExpiry,
} from "@/lib/demo-compliance-store"
import type {
  ComplianceMatchStatus,
  ComplianceRequirementReviewOverride,
  OpportunityComplianceReviewRecord,
} from "@/lib/demo-opportunity-store"
import type { EligibilityRequirement } from "@/lib/mock-data"

type MatchConfidence = "strong" | "uncertain"

type RequirementMatchRule = {
  patterns: readonly string[]
  documentTypes: readonly ComplianceDocumentType[]
  category: ComplianceDocumentCategory
  confidence: MatchConfidence
}

export type ComplianceRequirementMatchSource =
  | "Automatic"
  | "Manual selection"
  | "Linked evidence"
  | "Not applicable"
  | "No suggestion"

export type ComplianceRequirementMatchRow = {
  requirement: EligibilityRequirement
  automaticDocument: ComplianceDocumentRecord | null
  selectedDocument: ComplianceDocumentRecord | null
  effectiveDocument: ComplianceDocumentRecord | null
  override: ComplianceRequirementReviewOverride | null
  documentStatus: ComplianceDocumentStatus
  matchStatus: ComplianceMatchStatus
  matchSource: ComplianceRequirementMatchSource
  expiryDate: string | null
  daysUntilExpiry: number | null
}

export type ComplianceReviewSummary = {
  totalRequirements: number
  satisfied: number
  needsAttention: number
  missing: number
}

const requirementMatchRules = [
  {
    patterns: [
      "cac registration",
      "corporate affairs",
      "certificate of incorporation",
      "incorporation",
    ],
    documentTypes: ["CAC Certificate of Incorporation"],
    category: "Corporate Registration",
    confidence: "strong",
  },
  {
    patterns: ["cac status", "status report"],
    documentTypes: ["CAC Status Report"],
    category: "Corporate Registration",
    confidence: "strong",
  },
  {
    patterns: ["tax clearance", "company tax", "tax returns"],
    documentTypes: ["Tax Clearance Certificate"],
    category: "Tax and Statutory Compliance",
    confidence: "strong",
  },
  {
    patterns: ["pencom", "pension"],
    documentTypes: ["PENCOM Compliance Certificate"],
    category: "Tax and Statutory Compliance",
    confidence: "strong",
  },
  {
    patterns: ["nsitf", "social insurance"],
    documentTypes: ["NSITF Compliance Certificate"],
    category: "Tax and Statutory Compliance",
    confidence: "strong",
  },
  {
    patterns: ["itf", "industrial training"],
    documentTypes: ["ITF Compliance Certificate"],
    category: "Tax and Statutory Compliance",
    confidence: "strong",
  },
  {
    patterns: [
      "bpp",
      "contractor registration",
      "procurement registration",
      "contractors registration",
    ],
    documentTypes: ["BPP Contractor Registration"],
    category: "Procurement Registration",
    confidence: "strong",
  },
  {
    patterns: [
      "audited accounts",
      "audited financial",
      "financial statements",
      "financial returns",
    ],
    documentTypes: ["Audited Financial Statements"],
    category: "Financial Capacity",
    confidence: "strong",
  },
  {
    patterns: ["bank reference", "bank letter"],
    documentTypes: ["Bank Reference Letter"],
    category: "Financial Capacity",
    confidence: "strong",
  },
  {
    patterns: ["sworn affidavit", "affidavit"],
    documentTypes: ["Sworn Affidavit"],
    category: "Legal Declarations",
    confidence: "strong",
  },
  {
    patterns: ["anti-corruption", "anti corruption"],
    documentTypes: ["Anti-Corruption Policy"],
    category: "Governance and Policies",
    confidence: "strong",
  },
  {
    patterns: [
      "similar project",
      "project evidence",
      "job completion",
      "completion certificates",
      "photographs",
    ],
    documentTypes: ["Company Profile"],
    category: "Corporate Registration",
    confidence: "uncertain",
  },
  {
    patterns: [
      "key staff",
      "staff cv",
      "cvs",
      "professional certificate",
      "professional licence",
      "professional license",
    ],
    documentTypes: ["Professional Licences"],
    category: "Professional Credentials",
    confidence: "uncertain",
  },
  {
    patterns: ["insurance", "risk cover", "liability cover"],
    documentTypes: ["Insurance Certificate"],
    category: "Insurance and Risk",
    confidence: "strong",
  },
] as const satisfies readonly RequirementMatchRule[]

function normalizeSearchText(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function getRequirementSearchText(requirement: EligibilityRequirement) {
  return normalizeSearchText(`${requirement.label} ${requirement.notes}`)
}

function getRequirementMatchRule(requirement: EligibilityRequirement) {
  const searchText = getRequirementSearchText(requirement)

  return (
    requirementMatchRules.find((rule) =>
      rule.patterns.some((pattern) =>
        searchText.includes(normalizeSearchText(pattern))
      )
    ) ?? null
  )
}

function findDocumentById(
  documents: readonly ComplianceDocumentRecord[],
  documentId: string | null
) {
  if (!documentId) {
    return null
  }

  return documents.find((document) => document.id === documentId) ?? null
}

function findBestDocumentForRule(
  documents: readonly ComplianceDocumentRecord[],
  rule: RequirementMatchRule | null
) {
  if (!rule) {
    return null
  }

  const exactDocument =
    rule.documentTypes
      .map((documentType) =>
        documents.find((document) => document.documentType === documentType)
      )
      .find((document): document is ComplianceDocumentRecord =>
        Boolean(document)
      ) ?? null

  if (exactDocument) {
    return exactDocument
  }

  return (
    documents.find((document) => document.category === rule.category) ?? null
  )
}

function getRequirementOverride(
  review: OpportunityComplianceReviewRecord | null,
  requirementId: string
) {
  return (
    review?.requirementOverrides.find(
      (override) => override.requirementId === requirementId
    ) ?? null
  )
}

function documentMatchesRule(
  document: ComplianceDocumentRecord,
  rule: RequirementMatchRule | null
) {
  if (!rule) {
    return false
  }

  return (
    rule.documentTypes.includes(document.documentType) ||
    document.category === rule.category
  )
}

function getManualConfidence(
  document: ComplianceDocumentRecord,
  rule: RequirementMatchRule | null
) {
  if (!documentMatchesRule(document, rule)) {
    return "uncertain"
  }

  return rule?.confidence ?? "uncertain"
}

function getMatchStatus({
  document,
  confidence,
  documentStatus,
  statusOverride,
}: {
  document: ComplianceDocumentRecord | null
  confidence: MatchConfidence | null
  documentStatus: ComplianceDocumentStatus
  statusOverride: ComplianceRequirementReviewOverride["statusOverride"]
}): ComplianceMatchStatus {
  if (statusOverride === "Not Applicable") {
    return "Not Applicable"
  }

  if (!document || !document.fileName || documentStatus === "Missing") {
    return "Missing"
  }

  if (documentStatus === "Expired") {
    return "Expired"
  }

  if (documentStatus === "Expiring Soon") {
    return "Expiring Soon"
  }

  if (documentStatus === "Under Review" || confidence === "uncertain") {
    return "Needs Review"
  }

  return "Satisfied"
}

export function buildComplianceRequirementRows({
  requirements,
  documents,
  review,
  today,
}: {
  requirements: readonly EligibilityRequirement[]
  documents: readonly ComplianceDocumentRecord[]
  review: OpportunityComplianceReviewRecord | null
  today: Date
}) {
  return requirements.map<ComplianceRequirementMatchRow>((requirement) => {
    const rule = getRequirementMatchRule(requirement)
    const override = getRequirementOverride(review, requirement.id)
    const automaticDocument = findBestDocumentForRule(documents, rule)
    const selectedDocument = findDocumentById(
      documents,
      override?.selectedDocumentId ?? null
    )
    const linkedDocument = findDocumentById(
      documents,
      override?.linkedDocumentId ?? null
    )
    const effectiveDocument =
      linkedDocument ?? selectedDocument ?? automaticDocument
    const documentStatus = effectiveDocument
      ? getComplianceDocumentStatus(effectiveDocument, today)
      : "Missing"
    const matchSource: ComplianceRequirementMatchSource =
      override?.statusOverride === "Not Applicable"
        ? "Not applicable"
        : linkedDocument
          ? "Linked evidence"
          : selectedDocument
            ? "Manual selection"
            : automaticDocument
              ? "Automatic"
              : "No suggestion"
    const hasManualDocument = Boolean(linkedDocument ?? selectedDocument)
    const confidence =
      hasManualDocument && effectiveDocument
        ? getManualConfidence(effectiveDocument, rule)
        : rule?.confidence ?? null
    const matchStatus = getMatchStatus({
      document: effectiveDocument,
      confidence,
      documentStatus,
      statusOverride: override?.statusOverride ?? null,
    })

    return {
      requirement,
      automaticDocument,
      selectedDocument,
      effectiveDocument,
      override,
      documentStatus,
      matchStatus,
      matchSource,
      expiryDate: effectiveDocument?.expiryDate ?? null,
      daysUntilExpiry: effectiveDocument?.expiryDate
        ? getDaysUntilExpiry(effectiveDocument.expiryDate, today)
        : null,
    }
  })
}

export function calculateComplianceScore(
  rows: readonly ComplianceRequirementMatchRow[]
) {
  const applicableMandatoryRows = rows.filter(
    (row) =>
      row.requirement.mandatory && row.matchStatus !== "Not Applicable"
  )

  if (applicableMandatoryRows.length === 0) {
    return 0
  }

  const satisfiedMandatoryRows = applicableMandatoryRows.filter(
    (row) => row.matchStatus === "Satisfied"
  ).length

  return Math.round(
    (satisfiedMandatoryRows / applicableMandatoryRows.length) * 100
  )
}

export function calculateComplianceReviewSummary(
  rows: readonly ComplianceRequirementMatchRow[]
): ComplianceReviewSummary {
  return {
    totalRequirements: rows.length,
    satisfied: rows.filter((row) => row.matchStatus === "Satisfied").length,
    needsAttention: rows.filter((row) =>
      ["Expired", "Expiring Soon", "Needs Review"].includes(row.matchStatus)
    ).length,
    missing: rows.filter((row) => row.matchStatus === "Missing").length,
  }
}

export function getComplianceReviewBlockers(
  rows: readonly ComplianceRequirementMatchRow[]
) {
  if (rows.length === 0) {
    return [
      "No eligibility requirements have been captured for this tender yet.",
    ]
  }

  const mandatoryRows = rows.filter((row) => row.requirement.mandatory)

  if (mandatoryRows.length === 0) {
    return [
      "No mandatory eligibility requirements are available for completion.",
    ]
  }

  return mandatoryRows.flatMap((row) => {
    if (
      row.matchStatus === "Not Applicable" &&
      !row.override?.notApplicableReason.trim()
    ) {
      return [`${row.requirement.label}: not applicable reason is required.`]
    }

    if (
      row.matchStatus === "Missing" ||
      row.matchStatus === "Expired" ||
      row.matchStatus === "Needs Review"
    ) {
      return [`${row.requirement.label}: ${row.matchStatus}.`]
    }

    return []
  })
}
