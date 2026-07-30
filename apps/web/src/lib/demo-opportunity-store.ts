"use client"

import { useEffect, useSyncExternalStore } from "react"

import type {
  CurrencyCode,
  EligibilityRequirement,
  Opportunity,
  OpportunityOwner,
  ProcurementCategory,
  TenderIntakeReview,
  TenderLot,
  TenderSource,
} from "@/lib/mock-data"
import {
  activeOpportunities,
  currencyCodes,
  opportunityOwners,
  procurementCategories,
  riversStateTenderIntakeReview,
  riversStateTenderOpportunityId,
  tenderIntakeReviews,
  tenderSources,
} from "@/lib/mock-data"

const demoOpportunityStoreKey = "eldov-bidos-demo-opportunity-store-v1"

export const assessmentCategoryIds = [
  "mandatory-eligibility",
  "similar-project-experience",
  "technical-capability",
  "staff-availability",
  "equipment-availability",
  "supplier-readiness",
  "financial-capacity",
  "deadline-feasibility",
  "expected-profitability",
  "operational-risk",
  "strategic-value",
] as const

export type AssessmentCategoryId = (typeof assessmentCategoryIds)[number]

export type AssessmentCategoryDefinition = {
  id: AssessmentCategoryId
  label: string
  weight: number
}

export const assessmentCategories = [
  { id: "mandatory-eligibility", label: "Mandatory eligibility", weight: 14 },
  {
    id: "similar-project-experience",
    label: "Similar project experience",
    weight: 10,
  },
  { id: "technical-capability", label: "Technical capability", weight: 10 },
  { id: "staff-availability", label: "Staff availability", weight: 8 },
  { id: "equipment-availability", label: "Equipment availability", weight: 8 },
  { id: "supplier-readiness", label: "Supplier readiness", weight: 8 },
  { id: "financial-capacity", label: "Financial capacity", weight: 12 },
  { id: "deadline-feasibility", label: "Deadline feasibility", weight: 10 },
  { id: "expected-profitability", label: "Expected profitability", weight: 8 },
  { id: "operational-risk", label: "Operational risk", weight: 6 },
  { id: "strategic-value", label: "Strategic value", weight: 6 },
] as const satisfies readonly AssessmentCategoryDefinition[]

export const assessmentRiskLevels = [
  "Low",
  "Medium",
  "High",
  "Critical",
] as const

export type AssessmentRiskLevel = (typeof assessmentRiskLevels)[number]

export const assessmentItemStatuses = [
  "Not Started",
  "In Progress",
  "Completed",
] as const

export type AssessmentItemStatus = (typeof assessmentItemStatuses)[number]

export const managementDecisionStatuses = [
  "Undecided",
  "Pursue",
  "Hold",
  "Decline",
] as const

export const managementDecisionOutcomes = [
  "Pursue",
  "Hold",
  "Decline",
] as const

export type ManagementDecisionStatus =
  (typeof managementDecisionStatuses)[number]

export type ManagementDecisionOutcome =
  (typeof managementDecisionOutcomes)[number]

export const bidTaskStatuses = [
  "Not Started",
  "In Progress",
  "Blocked",
  "Completed",
] as const

export type BidTaskStatus = (typeof bidTaskStatuses)[number]

export const bidTaskPriorities = [
  "Low",
  "Medium",
  "High",
  "Critical",
] as const

export type BidTaskPriority = (typeof bidTaskPriorities)[number]

export const bidTaskDepartments = [
  "Procurement",
  "Technical",
  "Finance",
  "Legal",
  "Executive",
  "Operations",
  "Supply Chain",
] as const

export type BidTaskDepartment = (typeof bidTaskDepartments)[number]

export type OpportunityAssessmentItem = {
  categoryId: AssessmentCategoryId
  score: number
  notes: string
  riskLevel: AssessmentRiskLevel
  reviewer: OpportunityOwner
  status: AssessmentItemStatus
  updatedAt: string
}

export type OpportunityAssessmentDecision = {
  status: ManagementDecisionStatus
  reason: string
  decisionMaker: OpportunityOwner | ""
  decisionDate: string
}

export type OpportunityAssessmentTask = {
  id: string
  title: string
  description: string
  owner: OpportunityOwner
  department: BidTaskDepartment
  dueDate: string
  priority: BidTaskPriority
  relatedRequirement: string
  status: BidTaskStatus
  createdAt: string
  updatedAt: string
}

export type OpportunityAssessmentRecord = {
  opportunityId: string
  lastUpdated: string
  items: OpportunityAssessmentItem[]
  decision: OpportunityAssessmentDecision
  tasks: OpportunityAssessmentTask[]
}

export type OpportunityAssessmentDecisionUpdate = {
  status: ManagementDecisionOutcome
  reason: string
  decisionMaker: OpportunityOwner
  decisionDate: string
}

export type OpportunityAssessmentTaskUpdate = {
  id?: string
  title: string
  description: string
  owner: OpportunityOwner
  department: BidTaskDepartment
  dueDate: string
  priority: BidTaskPriority
  relatedRequirement: string
  status: BidTaskStatus
}

export type TenderIntakeReviewDraftValues = {
  tenderTitle: string
  procuringAgency: string
  tenderReference: string
  procurementType: string
  source: string
  publicationDate: string
  collectionDeadline: string
  submissionDeadline: string
  bidOpeningDate: string
  category: string
  description: string
  projectLocation: string
  estimatedValue: string
  currency: CurrencyCode
  lots: TenderLot[]
  tenderDocumentFee: string
  bidSecurityRequired: boolean
  bidSecurityAmountOrPercentage: string
  submissionMethod: string
  submissionAddress: string
  numberOfEnvelopes: string
  numberOfHardCopies: string
  softCopyRequired: boolean
  packagingNotes: string
  eligibilityRequirements: EligibilityRequirement[]
}

export type DemoTenderUploadInput = {
  source: TenderSource
  fileName: string
}

export const submissionApprovalIds = [
  "technical",
  "compliance",
  "commercial",
  "managing-director",
] as const

export type SubmissionApprovalId = (typeof submissionApprovalIds)[number]

export const submissionApprovalStatuses = [
  "Pending",
  "Approved",
  "Rejected",
] as const

export type SubmissionApprovalStatus =
  (typeof submissionApprovalStatuses)[number]

export type SubmissionApprovalDefinition = {
  id: SubmissionApprovalId
  label: string
  description: string
  defaultReviewerName: string
}

export const submissionApprovalDefinitions = [
  {
    id: "technical",
    label: "Technical Approval",
    description: "Technical proposal, methodology and delivery evidence.",
    defaultReviewerName: "Musa Danladi",
  },
  {
    id: "compliance",
    label: "Compliance Approval",
    description: "Mandatory eligibility and statutory documents.",
    defaultReviewerName: "Amina Okonkwo",
  },
  {
    id: "commercial",
    label: "Commercial Approval",
    description: "Financial proposal, pricing schedule and bid security.",
    defaultReviewerName: "Ifeoma Nwosu",
  },
  {
    id: "managing-director",
    label: "Managing Director Final Approval",
    description: "Final executive sign-off before tender delivery.",
    defaultReviewerName: "Adaeze Nwokolo",
  },
] as const satisfies readonly SubmissionApprovalDefinition[]

export type OpportunitySubmissionApproval = {
  id: SubmissionApprovalId
  status: SubmissionApprovalStatus
  reviewerName: string
  reviewDate: string
  notes: string
  updatedAt: string
}

export type SubmissionChecklistRequirementRule =
  | "always"
  | "bid-security"
  | "soft-copy"

export const submissionChecklistItemIds = [
  "tender-documents-signed",
  "technical-proposal-complete",
  "financial-proposal-complete",
  "compliance-documents-attached",
  "bid-security-attached",
  "hard-copies-prepared",
  "soft-copy-prepared",
  "envelopes-separated",
  "outer-envelope-labelled",
  "reference-and-lot-verified",
  "submission-address-confirmed",
  "submission-representative-assigned",
  "final-director-approval-completed",
] as const

export type SubmissionChecklistItemId =
  (typeof submissionChecklistItemIds)[number]

export type SubmissionChecklistDefinition = {
  id: SubmissionChecklistItemId
  label: string
  helper: string
  requirementRule: SubmissionChecklistRequirementRule
  defaultOwner: OpportunityOwner
}

export const submissionChecklistDefinitions = [
  {
    id: "tender-documents-signed",
    label: "Tender documents signed",
    helper: "Forms, declarations and schedules signed by an authorized officer.",
    requirementRule: "always",
    defaultOwner: "Amina Okonkwo",
  },
  {
    id: "technical-proposal-complete",
    label: "Technical proposal complete",
    helper: "Methodology, personnel, equipment and delivery plan are complete.",
    requirementRule: "always",
    defaultOwner: "Musa Danladi",
  },
  {
    id: "financial-proposal-complete",
    label: "Financial proposal complete",
    helper: "Pricing schedule, BOQ and commercial assumptions are complete.",
    requirementRule: "always",
    defaultOwner: "Ifeoma Nwosu",
  },
  {
    id: "compliance-documents-attached",
    label: "Mandatory compliance documents attached",
    helper: "Required statutory and eligibility documents are included.",
    requirementRule: "always",
    defaultOwner: "Amina Okonkwo",
  },
  {
    id: "bid-security-attached",
    label: "Bid security attached where required",
    helper: "Guarantee or bond attached when the tender requires bid security.",
    requirementRule: "bid-security",
    defaultOwner: "Ifeoma Nwosu",
  },
  {
    id: "hard-copies-prepared",
    label: "Required number of hard copies prepared",
    helper: "Physical copy count matches the tender instructions.",
    requirementRule: "always",
    defaultOwner: "Kelechi Udo",
  },
  {
    id: "soft-copy-prepared",
    label: "Soft copy prepared where required",
    helper: "USB drive, CD or upload package is prepared when required.",
    requirementRule: "soft-copy",
    defaultOwner: "Kelechi Udo",
  },
  {
    id: "envelopes-separated",
    label: "Technical and financial envelopes separated",
    helper: "Technical and commercial responses are sealed separately.",
    requirementRule: "always",
    defaultOwner: "Kelechi Udo",
  },
  {
    id: "outer-envelope-labelled",
    label: "Outer envelope correctly labelled",
    helper: "Outer package label follows the tender instruction exactly.",
    requirementRule: "always",
    defaultOwner: "Amina Okonkwo",
  },
  {
    id: "reference-and-lot-verified",
    label: "Tender reference and lot number verified",
    helper: "Tender reference, lot number and package names have been checked.",
    requirementRule: "always",
    defaultOwner: "Amina Okonkwo",
  },
  {
    id: "submission-address-confirmed",
    label: "Submission address confirmed",
    helper: "Delivery location, floor, office and closing time are confirmed.",
    requirementRule: "always",
    defaultOwner: "Kelechi Udo",
  },
  {
    id: "submission-representative-assigned",
    label: "Submission representative assigned",
    helper: "Named staff member is responsible for physical or portal submission.",
    requirementRule: "always",
    defaultOwner: "Kelechi Udo",
  },
  {
    id: "final-director-approval-completed",
    label: "Final director approval completed",
    helper: "Managing Director approval has been recorded before submission.",
    requirementRule: "always",
    defaultOwner: "Amina Okonkwo",
  },
] as const satisfies readonly SubmissionChecklistDefinition[]

export type OpportunitySubmissionChecklistItem = {
  id: SubmissionChecklistItemId
  required: boolean
  completed: boolean
  owner: OpportunityOwner
  notes: string
  updatedAt: string
}

export type RecordedOpportunitySubmission = {
  submissionMethod: string
  submittedBy: string
  submissionDate: string
  submissionTime: string
  receivingOfficer: string
  acknowledgementNumber: string
  submissionNotes: string
  receiptFilename: string
  photographFilename: string
  recordedAt: string
}

export type OpportunitySubmissionRecord = {
  opportunityId: string
  lastUpdated: string
  approvals: OpportunitySubmissionApproval[]
  checklistItems: OpportunitySubmissionChecklistItem[]
  readyMarkedAt: string | null
  submission: RecordedOpportunitySubmission | null
}

export type OpportunitySubmissionApprovalUpdate = {
  id: SubmissionApprovalId
  status: SubmissionApprovalStatus
  reviewerName: string
  reviewDate: string
  notes: string
}

export type OpportunitySubmissionChecklistItemUpdate = {
  id: SubmissionChecklistItemId
  completed?: boolean
  owner?: OpportunityOwner
  notes?: string
}

export type OpportunitySubmissionRecordInput = Omit<
  RecordedOpportunitySubmission,
  "recordedAt"
>

export type DemoOpportunityStoreState = {
  version: 1
  opportunities: Opportunity[]
  intakeReviews: TenderIntakeReview[]
  complianceReviews: OpportunityComplianceReviewRecord[]
  assessments: OpportunityAssessmentRecord[]
  submissions: OpportunitySubmissionRecord[]
}

export type DemoOpportunityUpdateResult = {
  lastUpdated: string
}

export const complianceMatchStatuses = [
  "Satisfied",
  "Missing",
  "Expired",
  "Expiring Soon",
  "Needs Review",
  "Not Applicable",
] as const

export type ComplianceMatchStatus = (typeof complianceMatchStatuses)[number]

export type ComplianceReviewStatus = "In progress" | "Complete"

export type ComplianceRequirementReviewOverride = {
  requirementId: string
  selectedDocumentId: string | null
  linkedDocumentId: string | null
  statusOverride: "Not Applicable" | null
  notApplicableReason: string
  notes: string
  updatedAt: string
}

export type OpportunityComplianceReviewRecord = {
  opportunityId: string
  status: ComplianceReviewStatus
  completedAt: string | null
  lastUpdated: string
  requirementOverrides: ComplianceRequirementReviewOverride[]
}

export type ComplianceRequirementReviewUpdate = {
  requirementId: string
  selectedDocumentId?: string | null
  linkedDocumentId?: string | null
  statusOverride?: "Not Applicable" | null
  notApplicableReason?: string
  notes?: string
}

type StoreListener = () => void

const listeners = new Set<StoreListener>()
let currentState = createDefaultDemoOpportunityState()
let hydrated = false

function getDateInputValue(date: Date) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, "0")
  const day = `${date.getDate()}`.padStart(2, "0")

  return `${year}-${month}-${day}`
}

function cloneOpportunity(opportunity: Opportunity): Opportunity {
  return { ...opportunity }
}

function cloneTenderIntakeReview(
  review: TenderIntakeReview
): TenderIntakeReview {
  return {
    ...review,
    document: { ...review.document },
    tenderIdentity: { ...review.tenderIdentity },
    importantDates: { ...review.importantDates },
    projectInformation: { ...review.projectInformation },
    lots: review.lots.map((lot) => ({ ...lot })),
    tenderCostsAndSecurity: { ...review.tenderCostsAndSecurity },
    submissionInstructions: { ...review.submissionInstructions },
    eligibilityRequirements: review.eligibilityRequirements.map(
      (requirement) => ({ ...requirement })
    ),
  }
}

function cloneComplianceRequirementReviewOverride(
  override: ComplianceRequirementReviewOverride
): ComplianceRequirementReviewOverride {
  return { ...override }
}

function cloneOpportunityComplianceReview(
  review: OpportunityComplianceReviewRecord
): OpportunityComplianceReviewRecord {
  return {
    ...review,
    requirementOverrides: review.requirementOverrides.map(
      cloneComplianceRequirementReviewOverride
    ),
  }
}

function cloneOpportunityAssessmentItem(
  item: OpportunityAssessmentItem
): OpportunityAssessmentItem {
  return { ...item }
}

function cloneOpportunityAssessmentTask(
  task: OpportunityAssessmentTask
): OpportunityAssessmentTask {
  return { ...task }
}

function cloneOpportunityAssessment(
  assessment: OpportunityAssessmentRecord
): OpportunityAssessmentRecord {
  return {
    ...assessment,
    decision: { ...assessment.decision },
    items: assessment.items.map(cloneOpportunityAssessmentItem),
    tasks: assessment.tasks.map(cloneOpportunityAssessmentTask),
  }
}

function cloneOpportunitySubmissionApproval(
  approval: OpportunitySubmissionApproval
): OpportunitySubmissionApproval {
  return { ...approval }
}

function cloneOpportunitySubmissionChecklistItem(
  item: OpportunitySubmissionChecklistItem
): OpportunitySubmissionChecklistItem {
  return { ...item }
}

function cloneRecordedOpportunitySubmission(
  submission: RecordedOpportunitySubmission
): RecordedOpportunitySubmission {
  return { ...submission }
}

function cloneOpportunitySubmission(
  submission: OpportunitySubmissionRecord
): OpportunitySubmissionRecord {
  return {
    ...submission,
    approvals: submission.approvals.map(cloneOpportunitySubmissionApproval),
    checklistItems: submission.checklistItems.map(
      cloneOpportunitySubmissionChecklistItem
    ),
    submission: submission.submission
      ? cloneRecordedOpportunitySubmission(submission.submission)
      : null,
  }
}

function createDefaultAssessmentItems(
  lastUpdated: string
): OpportunityAssessmentItem[] {
  const defaults: Record<
    AssessmentCategoryId,
    Omit<OpportunityAssessmentItem, "categoryId" | "updatedAt">
  > = {
    "mandatory-eligibility": {
      score: 3,
      notes:
        "Core statutory documents are available; bank reference and current compliance evidence need final confirmation.",
      riskLevel: "Medium",
      reviewer: "Amina Okonkwo",
      status: "In Progress",
    },
    "similar-project-experience": {
      score: 4,
      notes:
        "Comparable public-sector delivery evidence exists for recent civil works and infrastructure packages.",
      riskLevel: "Low",
      reviewer: "Chika Eze",
      status: "Completed",
    },
    "technical-capability": {
      score: 4,
      notes:
        "Technical team can prepare a credible methodology once lot-specific work plans are confirmed.",
      riskLevel: "Medium",
      reviewer: "Musa Danladi",
      status: "In Progress",
    },
    "staff-availability": {
      score: 3,
      notes:
        "Key staff are mostly available, with one project manager allocation to confirm before pursuit approval.",
      riskLevel: "Medium",
      reviewer: "Amina Okonkwo",
      status: "In Progress",
    },
    "equipment-availability": {
      score: 3,
      notes:
        "Owned plant covers core scope; lease confirmations are required for specialist equipment.",
      riskLevel: "Medium",
      reviewer: "Chika Eze",
      status: "In Progress",
    },
    "supplier-readiness": {
      score: 3,
      notes:
        "Preferred suppliers have been identified, but quotations and validity periods are still pending.",
      riskLevel: "Medium",
      reviewer: "Tunde Bello",
      status: "Not Started",
    },
    "financial-capacity": {
      score: 2,
      notes:
        "Bid fee and mobilisation exposure require finance review before management commits.",
      riskLevel: "High",
      reviewer: "Ifeoma Nwosu",
      status: "In Progress",
    },
    "deadline-feasibility": {
      score: 2,
      notes:
        "Submission window is tight and envelope preparation needs immediate sequencing.",
      riskLevel: "High",
      reviewer: "Kelechi Udo",
      status: "In Progress",
    },
    "expected-profitability": {
      score: 4,
      notes:
        "Margins are promising if supplier pricing stays within recent benchmarks.",
      riskLevel: "Low",
      reviewer: "Ifeoma Nwosu",
      status: "Not Started",
    },
    "operational-risk": {
      score: 2,
      notes:
        "Field logistics and stakeholder coordination could affect execution if not planned early.",
      riskLevel: "High",
      reviewer: "Musa Danladi",
      status: "In Progress",
    },
    "strategic-value": {
      score: 5,
      notes:
        "Strong strategic fit for Eldov's public infrastructure portfolio and reference base.",
      riskLevel: "Low",
      reviewer: "Amina Okonkwo",
      status: "Completed",
    },
  }

  return assessmentCategories.map((category) => ({
    categoryId: category.id,
    updatedAt: lastUpdated,
    ...defaults[category.id],
  }))
}

function createDefaultAssessmentTasks(
  opportunityId: string,
  lastUpdated: string
): OpportunityAssessmentTask[] {
  return [
    {
      id: `${opportunityId}-task-supplier-quotations`,
      title: "Request supplier quotations",
      description:
        "Collect current supplier quotations with validity dates for critical materials and subcontracted scope.",
      owner: "Tunde Bello",
      department: "Supply Chain",
      dueDate: "2026-08-01",
      priority: "High",
      relatedRequirement: "Supplier readiness",
      status: "In Progress",
      createdAt: lastUpdated,
      updatedAt: lastUpdated,
    },
    {
      id: `${opportunityId}-task-technical-methodology`,
      title: "Prepare technical methodology",
      description:
        "Draft execution methodology, staffing approach, programme assumptions and quality controls.",
      owner: "Musa Danladi",
      department: "Technical",
      dueDate: "2026-08-02",
      priority: "High",
      relatedRequirement: "Technical capability",
      status: "In Progress",
      createdAt: lastUpdated,
      updatedAt: lastUpdated,
    },
    {
      id: `${opportunityId}-task-bank-reference`,
      title: "Obtain bank reference letter",
      description:
        "Request a current bank reference letter addressed for this tender submission.",
      owner: "Ifeoma Nwosu",
      department: "Finance",
      dueDate: "2026-07-29",
      priority: "Critical",
      relatedRequirement: "Financial capacity",
      status: "Blocked",
      createdAt: lastUpdated,
      updatedAt: lastUpdated,
    },
    {
      id: `${opportunityId}-task-specification-review`,
      title: "Review tender specifications",
      description:
        "Review technical specifications, eligibility clauses and submission instructions for blockers.",
      owner: "Amina Okonkwo",
      department: "Procurement",
      dueDate: "2026-07-30",
      priority: "High",
      relatedRequirement: "Mandatory eligibility",
      status: "Completed",
      createdAt: lastUpdated,
      updatedAt: lastUpdated,
    },
    {
      id: `${opportunityId}-task-financial-proposal`,
      title: "Prepare financial proposal",
      description:
        "Build pricing assumptions, BOQ response, commercial clarifications and margin review pack.",
      owner: "Ifeoma Nwosu",
      department: "Finance",
      dueDate: "2026-08-03",
      priority: "Critical",
      relatedRequirement: "Expected profitability",
      status: "Not Started",
      createdAt: lastUpdated,
      updatedAt: lastUpdated,
    },
    {
      id: `${opportunityId}-task-director-approval`,
      title: "Obtain director approval",
      description:
        "Prepare management decision pack and obtain director sign-off before final submission work starts.",
      owner: "Amina Okonkwo",
      department: "Executive",
      dueDate: "2026-08-04",
      priority: "Critical",
      relatedRequirement: "Strategic value",
      status: "Not Started",
      createdAt: lastUpdated,
      updatedAt: lastUpdated,
    },
    {
      id: `${opportunityId}-task-submission-envelopes`,
      title: "Prepare submission envelopes",
      description:
        "Confirm envelope count, labels, sealing requirements and delivery sequence for physical submission.",
      owner: "Kelechi Udo",
      department: "Operations",
      dueDate: "2026-08-04",
      priority: "Medium",
      relatedRequirement: "Deadline feasibility",
      status: "Not Started",
      createdAt: lastUpdated,
      updatedAt: lastUpdated,
    },
  ]
}

function createDefaultOpportunityAssessment(
  opportunityId: string,
  lastUpdated: string
): OpportunityAssessmentRecord {
  return {
    opportunityId,
    lastUpdated,
    items: createDefaultAssessmentItems(lastUpdated),
    decision: {
      status: "Undecided",
      reason: "",
      decisionMaker: "",
      decisionDate: "",
    },
    tasks: createDefaultAssessmentTasks(opportunityId, lastUpdated),
  }
}

function getSubmissionChecklistRequired(
  definition: SubmissionChecklistDefinition,
  review: TenderIntakeReview | undefined
) {
  if (definition.requirementRule === "bid-security") {
    return review?.tenderCostsAndSecurity.bidSecurityRequired ?? false
  }

  if (definition.requirementRule === "soft-copy") {
    return review?.submissionInstructions.softCopyRequired ?? false
  }

  return true
}

function createDefaultSubmissionApprovals(
  lastUpdated: string
): OpportunitySubmissionApproval[] {
  return submissionApprovalDefinitions.map((definition) => ({
    id: definition.id,
    status: "Pending",
    reviewerName: definition.defaultReviewerName,
    reviewDate: "",
    notes: "",
    updatedAt: lastUpdated,
  }))
}

function createDefaultSubmissionChecklistItems(
  lastUpdated: string,
  review: TenderIntakeReview | undefined
): OpportunitySubmissionChecklistItem[] {
  return submissionChecklistDefinitions.map((definition) => ({
    id: definition.id,
    required: getSubmissionChecklistRequired(definition, review),
    completed: false,
    owner: definition.defaultOwner,
    notes: "",
    updatedAt: lastUpdated,
  }))
}

function createDefaultOpportunitySubmission(
  opportunityId: string,
  lastUpdated: string,
  review: TenderIntakeReview | undefined
): OpportunitySubmissionRecord {
  return {
    opportunityId,
    lastUpdated,
    approvals: createDefaultSubmissionApprovals(lastUpdated),
    checklistItems: createDefaultSubmissionChecklistItems(lastUpdated, review),
    readyMarkedAt: null,
    submission: null,
  }
}

function normalizeSubmissionApprovals(
  approvals: readonly OpportunitySubmissionApproval[],
  lastUpdated: string
): OpportunitySubmissionApproval[] {
  const approvalById = new Map(
    approvals.map((approval) => [approval.id, approval])
  )

  return submissionApprovalDefinitions.map((definition) => {
    const approval = approvalById.get(definition.id)

    return approval
      ? cloneOpportunitySubmissionApproval(approval)
      : {
          id: definition.id,
          status: "Pending",
          reviewerName: definition.defaultReviewerName,
          reviewDate: "",
          notes: "",
          updatedAt: lastUpdated,
        }
  })
}

function normalizeSubmissionChecklistItems(
  items: readonly OpportunitySubmissionChecklistItem[],
  lastUpdated: string,
  review: TenderIntakeReview | undefined
): OpportunitySubmissionChecklistItem[] {
  const itemById = new Map(items.map((item) => [item.id, item]))

  return submissionChecklistDefinitions.map((definition) => {
    const item = itemById.get(definition.id)

    return item
      ? {
          ...cloneOpportunitySubmissionChecklistItem(item),
          required: getSubmissionChecklistRequired(definition, review),
        }
      : {
          id: definition.id,
          required: getSubmissionChecklistRequired(definition, review),
          completed: false,
          owner: definition.defaultOwner,
          notes: "",
          updatedAt: lastUpdated,
        }
  })
}

function normalizeOpportunitySubmission(
  submission: OpportunitySubmissionRecord,
  lastUpdated: string,
  review: TenderIntakeReview | undefined
): OpportunitySubmissionRecord {
  return {
    ...cloneOpportunitySubmission(submission),
    approvals: normalizeSubmissionApprovals(submission.approvals, lastUpdated),
    checklistItems: normalizeSubmissionChecklistItems(
      submission.checklistItems,
      lastUpdated,
      review
    ),
  }
}

function createDefaultDemoOpportunityState(): DemoOpportunityStoreState {
  const opportunities = activeOpportunities.map(cloneOpportunity)
  const intakeReviews = tenderIntakeReviews.map(cloneTenderIntakeReview)
  const reviewByOpportunityId = new Map(
    intakeReviews.map((review) => [review.opportunityId, review])
  )

  return {
    version: 1,
    opportunities,
    intakeReviews,
    complianceReviews: [],
    assessments: opportunities.map((opportunity) =>
      createDefaultOpportunityAssessment(opportunity.id, opportunity.lastUpdated)
    ),
    submissions: opportunities.map((opportunity) =>
      createDefaultOpportunitySubmission(
        opportunity.id,
        opportunity.lastUpdated,
        reviewByOpportunityId.get(opportunity.id)
      )
    ),
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isString(value: unknown): value is string {
  return typeof value === "string"
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value)
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === "boolean"
}

function isProcurementCategory(value: string): value is ProcurementCategory {
  return (procurementCategories as readonly string[]).includes(value)
}

function isTenderSource(value: string): value is TenderSource {
  return (tenderSources as readonly string[]).includes(value)
}

function isCurrencyCode(value: string): value is CurrencyCode {
  return (currencyCodes as readonly string[]).includes(value)
}

function isOpportunityOwner(value: unknown): value is OpportunityOwner {
  return isString(value) && (opportunityOwners as readonly string[]).includes(value)
}

function isAssessmentCategoryId(
  value: unknown
): value is AssessmentCategoryId {
  return (
    isString(value) &&
    (assessmentCategoryIds as readonly string[]).includes(value)
  )
}

function isAssessmentRiskLevel(
  value: unknown
): value is AssessmentRiskLevel {
  return (
    isString(value) &&
    (assessmentRiskLevels as readonly string[]).includes(value)
  )
}

function isAssessmentItemStatus(
  value: unknown
): value is AssessmentItemStatus {
  return (
    isString(value) &&
    (assessmentItemStatuses as readonly string[]).includes(value)
  )
}

function isManagementDecisionStatus(
  value: unknown
): value is ManagementDecisionStatus {
  return (
    isString(value) &&
    (managementDecisionStatuses as readonly string[]).includes(value)
  )
}

function isBidTaskStatus(value: unknown): value is BidTaskStatus {
  return isString(value) && (bidTaskStatuses as readonly string[]).includes(value)
}

function isBidTaskPriority(value: unknown): value is BidTaskPriority {
  return (
    isString(value) && (bidTaskPriorities as readonly string[]).includes(value)
  )
}

function isBidTaskDepartment(value: unknown): value is BidTaskDepartment {
  return (
    isString(value) && (bidTaskDepartments as readonly string[]).includes(value)
  )
}

function isOpportunity(value: unknown): value is Opportunity {
  if (!isRecord(value)) {
    return false
  }

  return (
    isString(value.id) &&
    isString(value.reference) &&
    isString(value.title) &&
    isString(value.agency) &&
    isString(value.category) &&
    isProcurementCategory(value.category) &&
    isString(value.source) &&
    isTenderSource(value.source) &&
    isString(value.publicationDate) &&
    isString(value.stage) &&
    isNumber(value.readiness) &&
    isString(value.owner) &&
    isNumber(value.estimatedValue) &&
    isString(value.currency) &&
    isCurrencyCode(value.currency) &&
    isString(value.value) &&
    isString(value.location) &&
    isString(value.lastUpdated) &&
    isString(value.description)
  )
}

function isTenderLot(value: unknown): value is TenderLot {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.lotNumber) &&
    isString(value.projectTitle) &&
    isString(value.location)
  )
}

function isEligibilityRequirement(
  value: unknown
): value is EligibilityRequirement {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.label) &&
    isBoolean(value.mandatory) &&
    isString(value.notes)
  )
}

function isTenderIntakeReview(value: unknown): value is TenderIntakeReview {
  if (!isRecord(value)) {
    return false
  }

  const document = value.document
  const tenderIdentity = value.tenderIdentity
  const importantDates = value.importantDates
  const projectInformation = value.projectInformation
  const tenderCostsAndSecurity = value.tenderCostsAndSecurity
  const submissionInstructions = value.submissionInstructions
  const lots = value.lots
  const eligibilityRequirements = value.eligibilityRequirements

  return (
    isString(value.opportunityId) &&
    (value.status === "In progress" || value.status === "Complete") &&
    (value.stage === "Intake Review" || value.stage === "Assessment") &&
    isNumber(value.readiness) &&
    isNumber(value.completionPercentage) &&
    isRecord(document) &&
    isString(document.fileName) &&
    isString(document.fileType) &&
    isString(document.uploadSource) &&
    isString(document.uploadedDate) &&
    isString(document.previewPath) &&
    isNumber(document.pageCount) &&
    isRecord(tenderIdentity) &&
    isString(tenderIdentity.tenderTitle) &&
    isString(tenderIdentity.procuringAgency) &&
    isString(tenderIdentity.tenderReference) &&
    isString(tenderIdentity.procurementType) &&
    isString(tenderIdentity.source) &&
    isRecord(importantDates) &&
    isString(importantDates.publicationDate) &&
    isString(importantDates.collectionDeadline) &&
    isString(importantDates.submissionDeadline) &&
    isString(importantDates.bidOpeningDate) &&
    isRecord(projectInformation) &&
    isString(projectInformation.category) &&
    isString(projectInformation.description) &&
    isString(projectInformation.projectLocation) &&
    isString(projectInformation.estimatedValue) &&
    isString(projectInformation.currency) &&
    isCurrencyCode(projectInformation.currency) &&
    Array.isArray(lots) &&
    lots.every(isTenderLot) &&
    isRecord(tenderCostsAndSecurity) &&
    isString(tenderCostsAndSecurity.tenderDocumentFee) &&
    isBoolean(tenderCostsAndSecurity.bidSecurityRequired) &&
    isString(tenderCostsAndSecurity.bidSecurityAmountOrPercentage) &&
    isRecord(submissionInstructions) &&
    isString(submissionInstructions.submissionMethod) &&
    isString(submissionInstructions.submissionAddress) &&
    isString(submissionInstructions.numberOfEnvelopes) &&
    isString(submissionInstructions.numberOfHardCopies) &&
    isBoolean(submissionInstructions.softCopyRequired) &&
    isString(submissionInstructions.packagingNotes) &&
    Array.isArray(eligibilityRequirements) &&
    eligibilityRequirements.every(isEligibilityRequirement)
  )
}

function isComplianceReviewStatus(
  value: unknown
): value is ComplianceReviewStatus {
  return value === "In progress" || value === "Complete"
}

function isComplianceStatusOverride(
  value: unknown
): value is ComplianceRequirementReviewOverride["statusOverride"] {
  return value === null || value === "Not Applicable"
}

function isComplianceRequirementReviewOverride(
  value: unknown
): value is ComplianceRequirementReviewOverride {
  return (
    isRecord(value) &&
    isString(value.requirementId) &&
    (value.selectedDocumentId === null || isString(value.selectedDocumentId)) &&
    (value.linkedDocumentId === null || isString(value.linkedDocumentId)) &&
    isComplianceStatusOverride(value.statusOverride) &&
    isString(value.notApplicableReason) &&
    isString(value.notes) &&
    isString(value.updatedAt)
  )
}

function isOpportunityComplianceReviewRecord(
  value: unknown
): value is OpportunityComplianceReviewRecord {
  return (
    isRecord(value) &&
    isString(value.opportunityId) &&
    isComplianceReviewStatus(value.status) &&
    (value.completedAt === null || isString(value.completedAt)) &&
    isString(value.lastUpdated) &&
    Array.isArray(value.requirementOverrides) &&
    value.requirementOverrides.every(isComplianceRequirementReviewOverride)
  )
}

function isOpportunityAssessmentItem(
  value: unknown
): value is OpportunityAssessmentItem {
  return (
    isRecord(value) &&
    isAssessmentCategoryId(value.categoryId) &&
    isNumber(value.score) &&
    value.score >= 0 &&
    value.score <= 5 &&
    isString(value.notes) &&
    isAssessmentRiskLevel(value.riskLevel) &&
    isOpportunityOwner(value.reviewer) &&
    isAssessmentItemStatus(value.status) &&
    isString(value.updatedAt)
  )
}

function isOpportunityAssessmentDecision(
  value: unknown
): value is OpportunityAssessmentDecision {
  return (
    isRecord(value) &&
    isManagementDecisionStatus(value.status) &&
    isString(value.reason) &&
    (value.decisionMaker === "" || isOpportunityOwner(value.decisionMaker)) &&
    isString(value.decisionDate)
  )
}

function isOpportunityAssessmentTask(
  value: unknown
): value is OpportunityAssessmentTask {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.title) &&
    isString(value.description) &&
    isOpportunityOwner(value.owner) &&
    isBidTaskDepartment(value.department) &&
    isString(value.dueDate) &&
    isBidTaskPriority(value.priority) &&
    isString(value.relatedRequirement) &&
    isBidTaskStatus(value.status) &&
    isString(value.createdAt) &&
    isString(value.updatedAt)
  )
}

function isOpportunityAssessmentRecord(
  value: unknown
): value is OpportunityAssessmentRecord {
  return (
    isRecord(value) &&
    isString(value.opportunityId) &&
    isString(value.lastUpdated) &&
    Array.isArray(value.items) &&
    value.items.every(isOpportunityAssessmentItem) &&
    isOpportunityAssessmentDecision(value.decision) &&
    Array.isArray(value.tasks) &&
    value.tasks.every(isOpportunityAssessmentTask)
  )
}

function isSubmissionApprovalId(
  value: unknown
): value is SubmissionApprovalId {
  return (
    isString(value) &&
    (submissionApprovalIds as readonly string[]).includes(value)
  )
}

function isSubmissionApprovalStatus(
  value: unknown
): value is SubmissionApprovalStatus {
  return (
    isString(value) &&
    (submissionApprovalStatuses as readonly string[]).includes(value)
  )
}

function isOpportunitySubmissionApproval(
  value: unknown
): value is OpportunitySubmissionApproval {
  return (
    isRecord(value) &&
    isSubmissionApprovalId(value.id) &&
    isSubmissionApprovalStatus(value.status) &&
    isString(value.reviewerName) &&
    isString(value.reviewDate) &&
    isString(value.notes) &&
    isString(value.updatedAt)
  )
}

function isSubmissionChecklistItemId(
  value: unknown
): value is SubmissionChecklistItemId {
  return (
    isString(value) &&
    (submissionChecklistItemIds as readonly string[]).includes(value)
  )
}

function isOpportunitySubmissionChecklistItem(
  value: unknown
): value is OpportunitySubmissionChecklistItem {
  return (
    isRecord(value) &&
    isSubmissionChecklistItemId(value.id) &&
    isBoolean(value.required) &&
    isBoolean(value.completed) &&
    isOpportunityOwner(value.owner) &&
    isString(value.notes) &&
    isString(value.updatedAt)
  )
}

function isRecordedOpportunitySubmission(
  value: unknown
): value is RecordedOpportunitySubmission {
  return (
    isRecord(value) &&
    isString(value.submissionMethod) &&
    isString(value.submittedBy) &&
    isString(value.submissionDate) &&
    isString(value.submissionTime) &&
    isString(value.receivingOfficer) &&
    isString(value.acknowledgementNumber) &&
    isString(value.submissionNotes) &&
    isString(value.receiptFilename) &&
    isString(value.photographFilename) &&
    isString(value.recordedAt)
  )
}

function isOpportunitySubmissionRecord(
  value: unknown
): value is OpportunitySubmissionRecord {
  return (
    isRecord(value) &&
    isString(value.opportunityId) &&
    isString(value.lastUpdated) &&
    Array.isArray(value.approvals) &&
    value.approvals.every(isOpportunitySubmissionApproval) &&
    Array.isArray(value.checklistItems) &&
    value.checklistItems.every(isOpportunitySubmissionChecklistItem) &&
    (value.readyMarkedAt === null || isString(value.readyMarkedAt)) &&
    (value.submission === null ||
      isRecordedOpportunitySubmission(value.submission))
  )
}

function parseStoredState(value: string): DemoOpportunityStoreState | null {
  try {
    const parsed: unknown = JSON.parse(value)

    if (!isRecord(parsed)) {
      return null
    }

    const opportunities = parsed.opportunities
    const intakeReviews = parsed.intakeReviews
    const complianceReviews = parsed.complianceReviews
    const assessments = parsed.assessments
    const submissions = parsed.submissions

    if (!Array.isArray(opportunities) || !Array.isArray(intakeReviews)) {
      return null
    }

    return normalizeState({
      version: 1,
      opportunities: opportunities.filter(isOpportunity).map(cloneOpportunity),
      intakeReviews: intakeReviews
        .filter(isTenderIntakeReview)
        .map(cloneTenderIntakeReview),
      complianceReviews: Array.isArray(complianceReviews)
        ? complianceReviews
            .filter(isOpportunityComplianceReviewRecord)
            .map(cloneOpportunityComplianceReview)
        : [],
      assessments: Array.isArray(assessments)
        ? assessments
            .filter(isOpportunityAssessmentRecord)
            .map(cloneOpportunityAssessment)
        : [],
      submissions: Array.isArray(submissions)
        ? submissions
            .filter(isOpportunitySubmissionRecord)
            .map(cloneOpportunitySubmission)
        : [],
    })
  } catch {
    return null
  }
}

function normalizeState(
  state: DemoOpportunityStoreState
): DemoOpportunityStoreState {
  const defaults = createDefaultDemoOpportunityState()
  const opportunityIds = new Set(state.opportunities.map((item) => item.id))
  const reviewIds = new Set(state.intakeReviews.map((item) => item.opportunityId))
  const complianceReviewByOpportunityId = new Map<
    string,
    OpportunityComplianceReviewRecord
  >()
  const assessmentByOpportunityId = new Map<
    string,
    OpportunityAssessmentRecord
  >()
  const submissionByOpportunityId = new Map<
    string,
    OpportunitySubmissionRecord
  >()

  state.complianceReviews.forEach((review) => {
    if (!complianceReviewByOpportunityId.has(review.opportunityId)) {
      complianceReviewByOpportunityId.set(
        review.opportunityId,
        cloneOpportunityComplianceReview(review)
      )
    }
  })

  state.assessments.forEach((assessment) => {
    if (!assessmentByOpportunityId.has(assessment.opportunityId)) {
      assessmentByOpportunityId.set(
        assessment.opportunityId,
        cloneOpportunityAssessment(assessment)
      )
    }
  })

  state.submissions.forEach((submission) => {
    if (!submissionByOpportunityId.has(submission.opportunityId)) {
      submissionByOpportunityId.set(
        submission.opportunityId,
        cloneOpportunitySubmission(submission)
      )
    }
  })

  const opportunities = [
    ...state.opportunities.map(cloneOpportunity),
    ...defaults.opportunities
      .filter((opportunity) => !opportunityIds.has(opportunity.id))
      .map(cloneOpportunity),
  ]
  const normalizedOpportunityIds = new Set(
    opportunities.map((opportunity) => opportunity.id)
  )
  const intakeReviews = [
    ...state.intakeReviews.map(cloneTenderIntakeReview),
    ...defaults.intakeReviews
      .filter((review) => !reviewIds.has(review.opportunityId))
      .map(cloneTenderIntakeReview),
  ]
  const reviewByOpportunityId = new Map(
    intakeReviews.map((review) => [review.opportunityId, review])
  )

  return {
    version: 1,
    opportunities,
    intakeReviews,
    complianceReviews: Array.from(complianceReviewByOpportunityId.values()),
    assessments: [
      ...Array.from(assessmentByOpportunityId.values()).filter((assessment) =>
        normalizedOpportunityIds.has(assessment.opportunityId)
      ),
      ...opportunities
        .filter(
          (opportunity) => !assessmentByOpportunityId.has(opportunity.id)
        )
        .map((opportunity) =>
          createDefaultOpportunityAssessment(
            opportunity.id,
            opportunity.lastUpdated
          )
        ),
    ],
    submissions: opportunities.map((opportunity) => {
      const existingSubmission = submissionByOpportunityId.get(opportunity.id)
      const review = reviewByOpportunityId.get(opportunity.id)

      return normalizeOpportunitySubmission(
        existingSubmission ??
          createDefaultOpportunitySubmission(
            opportunity.id,
            opportunity.lastUpdated,
            review
          ),
        opportunity.lastUpdated,
        review
      )
    }),
  }
}

function notifyListeners() {
  listeners.forEach((listener) => listener())
}

function persistState(state: DemoOpportunityStoreState) {
  if (typeof window === "undefined") {
    return
  }

  window.localStorage.setItem(demoOpportunityStoreKey, JSON.stringify(state))
}

function setState(
  updater: (
    state: DemoOpportunityStoreState
  ) => DemoOpportunityStoreState
) {
  currentState = normalizeState(updater(currentState))
  persistState(currentState)
  notifyListeners()
}

function hydrateFromLocalStorage() {
  if (typeof window === "undefined") {
    return
  }

  const storedValue = window.localStorage.getItem(demoOpportunityStoreKey)
  const storedState = storedValue ? parseStoredState(storedValue) : null

  currentState = storedState ?? createDefaultDemoOpportunityState()
  hydrated = true
  persistState(currentState)
  notifyListeners()
}

function getSnapshot() {
  return currentState
}

function getServerSnapshot() {
  return currentState
}

function getHydratedSnapshot() {
  return hydrated
}

function getHydratedServerSnapshot() {
  return false
}

function subscribe(listener: StoreListener) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

function upsertOpportunity(opportunity: Opportunity, prepend = true) {
  setState((state) => {
    const nextOpportunity = cloneOpportunity(opportunity)
    const remaining = state.opportunities.filter(
      (item) => item.id !== nextOpportunity.id
    )

    return {
      ...state,
      opportunities: prepend
        ? [nextOpportunity, ...remaining]
        : [...remaining, nextOpportunity],
    }
  })
}

function upsertIntakeReview(review: TenderIntakeReview) {
  setState((state) => {
    const nextReview = cloneTenderIntakeReview(review)

    return {
      ...state,
      intakeReviews: [
        nextReview,
        ...state.intakeReviews.filter(
          (item) => item.opportunityId !== nextReview.opportunityId
        ),
      ],
    }
  })
}

function archiveOpportunity(opportunityId: string) {
  setState((state) => ({
    ...state,
    opportunities: state.opportunities.filter(
      (opportunity) => opportunity.id !== opportunityId
    ),
    complianceReviews: state.complianceReviews.filter(
      (review) => review.opportunityId !== opportunityId
    ),
    assessments: state.assessments.filter(
      (assessment) => assessment.opportunityId !== opportunityId
    ),
    submissions: state.submissions.filter(
      (submission) => submission.opportunityId !== opportunityId
    ),
  }))
}

function getSubmissionDeadlineDate(value: string) {
  return value.includes("T") ? value.split("T")[0] : value
}

function getProcurementCategory(value: string): ProcurementCategory {
  return isProcurementCategory(value) ? value : "Unclassified"
}

function getTenderSource(value: string): TenderSource {
  return isTenderSource(value) ? value : "State Procurement Notice"
}

function getCurrencyCode(value: string): CurrencyCode {
  return isCurrencyCode(value) ? value : "NGN"
}

function getNumericEstimatedValue(value: string) {
  const normalizedValue = Number(value.replace(/[^0-9.]/g, ""))

  return Number.isFinite(normalizedValue) ? normalizedValue : 0
}

function getOpportunityValueLabel(value: string, currency: CurrencyCode) {
  const trimmedValue = value.trim()

  if (trimmedValue.length === 0) {
    return "Pending review"
  }

  const numericValue = getNumericEstimatedValue(trimmedValue)

  if (numericValue > 0 && /^\d+(\.\d+)?$/.test(trimmedValue)) {
    return `${currency} ${numericValue.toLocaleString("en-NG")}`
  }

  return trimmedValue
}

function getExistingReview(
  state: DemoOpportunityStoreState,
  opportunityId: string
) {
  return (
    state.intakeReviews.find((review) => review.opportunityId === opportunityId) ??
    cloneTenderIntakeReview(riversStateTenderIntakeReview)
  )
}

function createDefaultComplianceReview(
  opportunityId: string,
  lastUpdated: string
): OpportunityComplianceReviewRecord {
  return {
    opportunityId,
    status: "In progress",
    completedAt: null,
    lastUpdated,
    requirementOverrides: [],
  }
}

function getExistingComplianceReview(
  state: DemoOpportunityStoreState,
  opportunityId: string,
  lastUpdated: string
) {
  return (
    state.complianceReviews.find(
      (review) => review.opportunityId === opportunityId
    ) ?? createDefaultComplianceReview(opportunityId, lastUpdated)
  )
}

function getExistingAssessment(
  state: DemoOpportunityStoreState,
  opportunityId: string,
  lastUpdated: string
) {
  return (
    state.assessments.find(
      (assessment) => assessment.opportunityId === opportunityId
    ) ?? createDefaultOpportunityAssessment(opportunityId, lastUpdated)
  )
}

function getExistingSubmission(
  state: DemoOpportunityStoreState,
  opportunityId: string,
  lastUpdated: string
) {
  const review = state.intakeReviews.find(
    (item) => item.opportunityId === opportunityId
  )
  const submission =
    state.submissions.find((item) => item.opportunityId === opportunityId) ??
    createDefaultOpportunitySubmission(opportunityId, lastUpdated, review)

  return normalizeOpportunitySubmission(submission, lastUpdated, review)
}

function getExistingRequirementOverride(
  review: OpportunityComplianceReviewRecord,
  requirementId: string,
  updatedAt: string
): ComplianceRequirementReviewOverride {
  return (
    review.requirementOverrides.find(
      (override) => override.requirementId === requirementId
    ) ?? {
      requirementId,
      selectedDocumentId: null,
      linkedDocumentId: null,
      statusOverride: null,
      notApplicableReason: "",
      notes: "",
      updatedAt,
    }
  )
}

function upsertComplianceReviewRecord(
  reviews: readonly OpportunityComplianceReviewRecord[],
  review: OpportunityComplianceReviewRecord
) {
  return [
    cloneOpportunityComplianceReview(review),
    ...reviews.filter((item) => item.opportunityId !== review.opportunityId),
  ]
}

function upsertAssessmentRecord(
  assessments: readonly OpportunityAssessmentRecord[],
  assessment: OpportunityAssessmentRecord
) {
  return [
    cloneOpportunityAssessment(assessment),
    ...assessments.filter((item) => item.opportunityId !== assessment.opportunityId),
  ]
}

function upsertSubmissionRecord(
  submissions: readonly OpportunitySubmissionRecord[],
  submission: OpportunitySubmissionRecord
) {
  return [
    cloneOpportunitySubmission(submission),
    ...submissions.filter((item) => item.opportunityId !== submission.opportunityId),
  ]
}

function createAssessmentTaskId(title: string) {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 36)

  return `assessment-task-${slug || "new"}-${Date.now().toString(36)}`
}

function getOpportunityStageForDecision(
  status: ManagementDecisionOutcome
): Opportunity["stage"] {
  if (status === "Pursue") {
    return "Preparation"
  }

  if (status === "Hold") {
    return "On Hold"
  }

  return "Declined"
}

function createReviewFromValues({
  baseReview,
  values,
  status,
  stage,
  readiness,
  completionPercentage,
}: {
  baseReview: TenderIntakeReview
  values: TenderIntakeReviewDraftValues
  status: TenderIntakeReview["status"]
  stage: TenderIntakeReview["stage"]
  readiness: number
  completionPercentage: number
}): TenderIntakeReview {
  return {
    ...cloneTenderIntakeReview(baseReview),
    status,
    stage,
    readiness,
    completionPercentage,
    tenderIdentity: {
      tenderTitle: values.tenderTitle.trim(),
      procuringAgency: values.procuringAgency.trim(),
      tenderReference: values.tenderReference.trim(),
      procurementType: values.procurementType.trim(),
      source: values.source.trim(),
    },
    importantDates: {
      publicationDate: values.publicationDate,
      collectionDeadline: values.collectionDeadline,
      submissionDeadline: values.submissionDeadline,
      bidOpeningDate: values.bidOpeningDate,
    },
    projectInformation: {
      category: values.category.trim(),
      description: values.description.trim(),
      projectLocation: values.projectLocation.trim(),
      estimatedValue: values.estimatedValue.trim(),
      currency: values.currency,
    },
    lots: values.lots.map((lot) => ({ ...lot })),
    tenderCostsAndSecurity: {
      tenderDocumentFee: values.tenderDocumentFee.trim(),
      bidSecurityRequired: values.bidSecurityRequired,
      bidSecurityAmountOrPercentage:
        values.bidSecurityAmountOrPercentage.trim(),
    },
    submissionInstructions: {
      submissionMethod: values.submissionMethod.trim(),
      submissionAddress: values.submissionAddress.trim(),
      numberOfEnvelopes: values.numberOfEnvelopes.trim(),
      numberOfHardCopies: values.numberOfHardCopies.trim(),
      softCopyRequired: values.softCopyRequired,
      packagingNotes: values.packagingNotes.trim(),
    },
    eligibilityRequirements: values.eligibilityRequirements.map(
      (requirement) => ({ ...requirement })
    ),
  }
}

function updateOpportunityFromReviewValues({
  opportunity,
  values,
  lastUpdated,
  complete,
}: {
  opportunity: Opportunity
  values: TenderIntakeReviewDraftValues
  lastUpdated: string
  complete: boolean
}): Opportunity {
  const currency = getCurrencyCode(values.currency)

  return {
    ...opportunity,
    reference: values.tenderReference.trim() || opportunity.reference,
    title: values.tenderTitle.trim() || opportunity.title,
    agency: values.procuringAgency.trim() || opportunity.agency,
    category: getProcurementCategory(values.category),
    source: getTenderSource(values.source),
    publicationDate: values.publicationDate || opportunity.publicationDate,
    deadline:
      getSubmissionDeadlineDate(values.submissionDeadline) ||
      opportunity.deadline,
    stage: complete ? "Assessment" : opportunity.stage,
    readiness: complete ? 20 : opportunity.readiness,
    currency,
    estimatedValue: getNumericEstimatedValue(values.estimatedValue),
    value: getOpportunityValueLabel(values.estimatedValue, currency),
    location: values.projectLocation.trim() || opportunity.location,
    lastUpdated,
    description: values.description.trim() || opportunity.description,
    isTemporary: complete ? false : opportunity.isTemporary,
  }
}

function saveIntakeReviewDraft(
  opportunityId: string,
  values: TenderIntakeReviewDraftValues,
  completionPercentage: number
): DemoOpportunityUpdateResult {
  const lastUpdated = getDateInputValue(new Date())

  setState((state) => {
    const review = getExistingReview(state, opportunityId)
    const nextReview = createReviewFromValues({
      baseReview: review,
      values,
      status: review.status,
      stage: review.stage,
      readiness: review.readiness,
      completionPercentage,
    })

    return {
      ...state,
      intakeReviews: [
        nextReview,
        ...state.intakeReviews.filter(
          (item) => item.opportunityId !== opportunityId
        ),
      ],
      opportunities: state.opportunities.map((opportunity) =>
        opportunity.id === opportunityId
          ? updateOpportunityFromReviewValues({
              opportunity,
              values,
              lastUpdated,
              complete: false,
            })
          : opportunity
      ),
    }
  })

  return { lastUpdated }
}

function completeIntakeReview(
  opportunityId: string,
  values: TenderIntakeReviewDraftValues
): DemoOpportunityUpdateResult {
  const lastUpdated = getDateInputValue(new Date())

  setState((state) => {
    const review = getExistingReview(state, opportunityId)
    const nextReview = createReviewFromValues({
      baseReview: review,
      values,
      status: "Complete",
      stage: "Assessment",
      readiness: 20,
      completionPercentage: 100,
    })

    return {
      ...state,
      intakeReviews: [
        nextReview,
        ...state.intakeReviews.filter(
          (item) => item.opportunityId !== opportunityId
        ),
      ],
      opportunities: state.opportunities.map((opportunity) =>
        opportunity.id === opportunityId
          ? updateOpportunityFromReviewValues({
              opportunity,
              values,
              lastUpdated,
              complete: true,
            })
          : opportunity
      ),
    }
  })

  return { lastUpdated }
}

function saveComplianceRequirementReview(
  opportunityId: string,
  update: ComplianceRequirementReviewUpdate
): DemoOpportunityUpdateResult {
  const lastUpdated = getDateInputValue(new Date())

  setState((state) => {
    const review = getExistingComplianceReview(state, opportunityId, lastUpdated)
    const existingOverride = getExistingRequirementOverride(
      review,
      update.requirementId,
      lastUpdated
    )
    const nextOverride: ComplianceRequirementReviewOverride = {
      ...existingOverride,
      selectedDocumentId:
        update.selectedDocumentId === undefined
          ? existingOverride.selectedDocumentId
          : update.selectedDocumentId,
      linkedDocumentId:
        update.linkedDocumentId === undefined
          ? existingOverride.linkedDocumentId
          : update.linkedDocumentId,
      statusOverride:
        update.statusOverride === undefined
          ? existingOverride.statusOverride
          : update.statusOverride,
      notApplicableReason:
        update.notApplicableReason === undefined
          ? existingOverride.notApplicableReason
          : update.notApplicableReason,
      notes: update.notes === undefined ? existingOverride.notes : update.notes,
      updatedAt: lastUpdated,
    }
    const nextReview: OpportunityComplianceReviewRecord = {
      ...cloneOpportunityComplianceReview(review),
      status: review.status === "Complete" ? "Complete" : "In progress",
      lastUpdated,
      requirementOverrides: [
        nextOverride,
        ...review.requirementOverrides.filter(
          (override) => override.requirementId !== update.requirementId
        ),
      ],
    }

    return {
      ...state,
      complianceReviews: upsertComplianceReviewRecord(
        state.complianceReviews,
        nextReview
      ),
    }
  })

  return { lastUpdated }
}

function completeComplianceReview(
  opportunityId: string
): DemoOpportunityUpdateResult {
  const lastUpdated = getDateInputValue(new Date())

  setState((state) => {
    const review = getExistingComplianceReview(state, opportunityId, lastUpdated)
    const nextReview: OpportunityComplianceReviewRecord = {
      ...cloneOpportunityComplianceReview(review),
      status: "Complete",
      completedAt: lastUpdated,
      lastUpdated,
    }

    return {
      ...state,
      complianceReviews: upsertComplianceReviewRecord(
        state.complianceReviews,
        nextReview
      ),
      opportunities: state.opportunities.map((opportunity) =>
        opportunity.id === opportunityId
          ? {
              ...opportunity,
              readiness: 40,
              lastUpdated,
            }
          : opportunity
      ),
    }
  })

  return { lastUpdated }
}

function saveAssessmentItems(
  opportunityId: string,
  items: readonly OpportunityAssessmentItem[]
): DemoOpportunityUpdateResult {
  const lastUpdated = getDateInputValue(new Date())

  setState((state) => {
    const assessment = getExistingAssessment(state, opportunityId, lastUpdated)
    const defaultItemByCategoryId = new Map(
      createDefaultAssessmentItems(lastUpdated).map((item) => [
        item.categoryId,
        item,
      ])
    )
    const itemByCategoryId = new Map(
      items.map((item) => [
        item.categoryId,
        {
          ...cloneOpportunityAssessmentItem(item),
          score: Math.min(5, Math.max(0, Math.round(item.score))),
          notes: item.notes.trim(),
          updatedAt: lastUpdated,
        },
      ])
    )
    const nextAssessment: OpportunityAssessmentRecord = {
      ...cloneOpportunityAssessment(assessment),
      lastUpdated,
      items: assessmentCategories.map((category) => {
        const item = itemByCategoryId.get(category.id)
        const defaultItem = defaultItemByCategoryId.get(category.id)

        return item ?? defaultItem ?? {
          categoryId: category.id,
          score: 0,
          notes: "",
          riskLevel: "Medium",
          reviewer: "Unassigned",
          status: "Not Started",
          updatedAt: lastUpdated,
        }
      }),
    }

    return {
      ...state,
      assessments: upsertAssessmentRecord(state.assessments, nextAssessment),
    }
  })

  return { lastUpdated }
}

function saveAssessmentDecision(
  opportunityId: string,
  decision: OpportunityAssessmentDecisionUpdate
): DemoOpportunityUpdateResult {
  const lastUpdated = getDateInputValue(new Date())

  setState((state) => {
    const assessment = getExistingAssessment(state, opportunityId, lastUpdated)
    const nextAssessment: OpportunityAssessmentRecord = {
      ...cloneOpportunityAssessment(assessment),
      lastUpdated,
      decision: {
        status: decision.status,
        reason: decision.reason.trim(),
        decisionMaker: decision.decisionMaker,
        decisionDate: decision.decisionDate,
      },
    }
    const nextStage = getOpportunityStageForDecision(decision.status)

    return {
      ...state,
      assessments: upsertAssessmentRecord(state.assessments, nextAssessment),
      opportunities: state.opportunities.map((opportunity) =>
        opportunity.id === opportunityId
          ? {
              ...opportunity,
              stage: nextStage,
              readiness:
                decision.status === "Pursue" ? 50 : opportunity.readiness,
              lastUpdated,
            }
          : opportunity
      ),
    }
  })

  return { lastUpdated }
}

function upsertAssessmentTask(
  opportunityId: string,
  task: OpportunityAssessmentTaskUpdate
): DemoOpportunityUpdateResult {
  const lastUpdated = getDateInputValue(new Date())

  setState((state) => {
    const assessment = getExistingAssessment(state, opportunityId, lastUpdated)
    const existingTask = task.id
      ? assessment.tasks.find((item) => item.id === task.id)
      : undefined
    const taskId = task.id ?? createAssessmentTaskId(task.title)
    const nextTask: OpportunityAssessmentTask = {
      id: taskId,
      title: task.title.trim(),
      description: task.description.trim(),
      owner: task.owner,
      department: task.department,
      dueDate: task.dueDate,
      priority: task.priority,
      relatedRequirement: task.relatedRequirement.trim(),
      status: task.status,
      createdAt: existingTask?.createdAt ?? lastUpdated,
      updatedAt: lastUpdated,
    }
    const nextAssessment: OpportunityAssessmentRecord = {
      ...cloneOpportunityAssessment(assessment),
      lastUpdated,
      tasks: existingTask
        ? assessment.tasks.map((item) => (item.id === taskId ? nextTask : item))
        : [nextTask, ...assessment.tasks],
    }

    return {
      ...state,
      assessments: upsertAssessmentRecord(state.assessments, nextAssessment),
    }
  })

  return { lastUpdated }
}

function deleteAssessmentTask(
  opportunityId: string,
  taskId: string
): DemoOpportunityUpdateResult {
  const lastUpdated = getDateInputValue(new Date())

  setState((state) => {
    const assessment = getExistingAssessment(state, opportunityId, lastUpdated)
    const nextAssessment: OpportunityAssessmentRecord = {
      ...cloneOpportunityAssessment(assessment),
      lastUpdated,
      tasks: assessment.tasks.filter((task) => task.id !== taskId),
    }

    return {
      ...state,
      assessments: upsertAssessmentRecord(state.assessments, nextAssessment),
    }
  })

  return { lastUpdated }
}

function getRequiredApprovalIds() {
  return submissionApprovalDefinitions.map((definition) => definition.id)
}

function getPrerequisiteApprovalIds() {
  return submissionApprovalDefinitions
    .filter((definition) => definition.id !== "managing-director")
    .map((definition) => definition.id)
}

function requiredApprovalsAreApproved(
  approvals: readonly OpportunitySubmissionApproval[]
) {
  const approvedApprovalIds = new Set(
    approvals
      .filter((approval) => approval.status === "Approved")
      .map((approval) => approval.id)
  )

  return getRequiredApprovalIds().every((approvalId) =>
    approvedApprovalIds.has(approvalId)
  )
}

function prerequisiteApprovalsAreApproved(
  approvals: readonly OpportunitySubmissionApproval[]
) {
  const approvedApprovalIds = new Set(
    approvals
      .filter((approval) => approval.status === "Approved")
      .map((approval) => approval.id)
  )

  return getPrerequisiteApprovalIds().every((approvalId) =>
    approvedApprovalIds.has(approvalId)
  )
}

function requiredChecklistItemsAreCompleted(
  checklistItems: readonly OpportunitySubmissionChecklistItem[]
) {
  return checklistItems
    .filter((item) => item.required)
    .every((item) => item.completed)
}

function saveSubmissionApproval(
  opportunityId: string,
  update: OpportunitySubmissionApprovalUpdate
): DemoOpportunityUpdateResult {
  const lastUpdated = getDateInputValue(new Date())

  setState((state) => {
    const submission = getExistingSubmission(state, opportunityId, lastUpdated)

    if (update.status === "Rejected" && update.notes.trim().length === 0) {
      return state
    }

    if (
      update.id === "managing-director" &&
      update.status !== "Pending" &&
      !prerequisiteApprovalsAreApproved(submission.approvals)
    ) {
      return state
    }

    const nextApproval: OpportunitySubmissionApproval = {
      id: update.id,
      status: update.status,
      reviewerName: update.reviewerName.trim(),
      reviewDate: update.reviewDate,
      notes: update.notes.trim(),
      updatedAt: lastUpdated,
    }
    const nextChecklistItems = submission.checklistItems.map((item) =>
      item.id === "final-director-approval-completed" &&
      update.id === "managing-director" &&
      update.status === "Approved"
        ? {
            ...item,
            completed: true,
            updatedAt: lastUpdated,
          }
        : item
    )
    const nextSubmission: OpportunitySubmissionRecord = {
      ...cloneOpportunitySubmission(submission),
      lastUpdated,
      approvals: submission.approvals.map((approval) =>
        approval.id === update.id ? nextApproval : approval
      ),
      checklistItems: nextChecklistItems,
      readyMarkedAt:
        update.status === "Approved" ? submission.readyMarkedAt : null,
    }

    return {
      ...state,
      submissions: upsertSubmissionRecord(state.submissions, nextSubmission),
      opportunities:
        update.status === "Approved"
          ? state.opportunities
          : state.opportunities.map((opportunity) =>
              opportunity.id === opportunityId &&
              opportunity.stage === "Ready to Submit"
                ? {
                    ...opportunity,
                    stage: "Awaiting Approval",
                    readiness: Math.min(opportunity.readiness, 89),
                    lastUpdated,
                  }
                : opportunity
            ),
    }
  })

  return { lastUpdated }
}

function saveSubmissionChecklistItem(
  opportunityId: string,
  update: OpportunitySubmissionChecklistItemUpdate
): DemoOpportunityUpdateResult {
  const lastUpdated = getDateInputValue(new Date())

  setState((state) => {
    const submission = getExistingSubmission(state, opportunityId, lastUpdated)
    const nextSubmission: OpportunitySubmissionRecord = {
      ...cloneOpportunitySubmission(submission),
      lastUpdated,
      checklistItems: submission.checklistItems.map((item) =>
        item.id === update.id
          ? {
              ...item,
              completed: update.completed ?? item.completed,
              owner: update.owner ?? item.owner,
              notes:
                update.notes === undefined ? item.notes : update.notes.trim(),
              updatedAt: lastUpdated,
            }
          : item
      ),
      readyMarkedAt:
        update.completed === false ? null : submission.readyMarkedAt,
    }

    return {
      ...state,
      submissions: upsertSubmissionRecord(state.submissions, nextSubmission),
      opportunities:
        update.completed === false
          ? state.opportunities.map((opportunity) =>
              opportunity.id === opportunityId &&
              opportunity.stage === "Ready to Submit"
                ? {
                    ...opportunity,
                    stage: "Awaiting Approval",
                    readiness: Math.min(opportunity.readiness, 89),
                    lastUpdated,
                  }
                : opportunity
            )
          : state.opportunities,
    }
  })

  return { lastUpdated }
}

function markOpportunityReadyForSubmission(
  opportunityId: string
): DemoOpportunityUpdateResult {
  const lastUpdated = getDateInputValue(new Date())

  setState((state) => {
    const submission = getExistingSubmission(state, opportunityId, lastUpdated)

    if (
      !requiredApprovalsAreApproved(submission.approvals) ||
      !requiredChecklistItemsAreCompleted(submission.checklistItems)
    ) {
      return state
    }

    const nextSubmission: OpportunitySubmissionRecord = {
      ...cloneOpportunitySubmission(submission),
      lastUpdated,
      readyMarkedAt: lastUpdated,
    }

    return {
      ...state,
      submissions: upsertSubmissionRecord(state.submissions, nextSubmission),
      opportunities: state.opportunities.map((opportunity) =>
        opportunity.id === opportunityId
          ? {
              ...opportunity,
              stage: "Ready to Submit",
              readiness: 90,
              lastUpdated,
            }
          : opportunity
      ),
    }
  })

  return { lastUpdated }
}

function recordOpportunitySubmission(
  opportunityId: string,
  input: OpportunitySubmissionRecordInput
): DemoOpportunityUpdateResult {
  const lastUpdated = getDateInputValue(new Date())

  setState((state) => {
    const submission = getExistingSubmission(state, opportunityId, lastUpdated)

    if (
      !requiredApprovalsAreApproved(submission.approvals) ||
      !requiredChecklistItemsAreCompleted(submission.checklistItems)
    ) {
      return state
    }

    const nextSubmission: OpportunitySubmissionRecord = {
      ...cloneOpportunitySubmission(submission),
      lastUpdated,
      readyMarkedAt: submission.readyMarkedAt ?? lastUpdated,
      submission: {
        submissionMethod: input.submissionMethod.trim(),
        submittedBy: input.submittedBy.trim(),
        submissionDate: input.submissionDate,
        submissionTime: input.submissionTime,
        receivingOfficer: input.receivingOfficer.trim(),
        acknowledgementNumber: input.acknowledgementNumber.trim(),
        submissionNotes: input.submissionNotes.trim(),
        receiptFilename: input.receiptFilename.trim(),
        photographFilename: input.photographFilename.trim(),
        recordedAt: lastUpdated,
      },
    }

    return {
      ...state,
      submissions: upsertSubmissionRecord(state.submissions, nextSubmission),
      opportunities: state.opportunities.map((opportunity) =>
        opportunity.id === opportunityId
          ? {
              ...opportunity,
              stage: "Submitted",
              readiness: 100,
              submittedAt: input.submissionDate,
              lastUpdated,
            }
          : opportunity
      ),
    }
  })

  return { lastUpdated }
}

function stageDemoTenderUpload(upload: DemoTenderUploadInput) {
  const uploadedDate = getDateInputValue(new Date())
  const opportunity: Opportunity = {
    id: riversStateTenderOpportunityId,
    reference: "RSMW/WORKS/2025/PREQ-DEMO",
    title: "Pending document review",
    agency: "Rivers State Ministry of Works",
    lotNumber: "Multiple lots",
    category: "Civil Works",
    source: upload.source,
    publicationDate: "2025-03-21",
    deadline: "2025-04-04",
    stage: "Intake Review",
    readiness: 0,
    owner: "Unassigned",
    estimatedValue: 0,
    currency: "NGN",
    value: "Pending",
    location: "Rivers State",
    lastUpdated: uploadedDate,
    uploadedFileName: upload.fileName,
    isTemporary: true,
    description:
      "Temporary Rivers State tender upload awaiting manual intake review. Demo data only; persistence and AI extraction will be connected later.",
  }
  const review: TenderIntakeReview = {
    ...cloneTenderIntakeReview(riversStateTenderIntakeReview),
    status: "In progress",
    stage: "Intake Review",
    readiness: 0,
    completionPercentage: 92,
    document: {
      ...riversStateTenderIntakeReview.document,
      fileName: upload.fileName,
      uploadSource: upload.source,
      uploadedDate,
    },
  }

  setState((state) => ({
    ...state,
    opportunities: [
      opportunity,
      ...state.opportunities.filter(
        (item) => item.id !== riversStateTenderOpportunityId
      ),
    ],
    intakeReviews: [
      review,
      ...state.intakeReviews.filter(
        (item) => item.opportunityId !== riversStateTenderOpportunityId
      ),
    ],
  }))
}

export function useDemoOpportunityStore() {
  const state = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  )
  const isHydrated = useSyncExternalStore(
    subscribe,
    getHydratedSnapshot,
    getHydratedServerSnapshot
  )

  useEffect(() => {
    hydrateFromLocalStorage()

    function handleStorage(event: StorageEvent) {
      if (event.key !== demoOpportunityStoreKey || event.newValue === null) {
        return
      }

      const storedState = parseStoredState(event.newValue)

      if (!storedState) {
        return
      }

      currentState = storedState
      hydrated = true
      notifyListeners()
    }

    window.addEventListener("storage", handleStorage)

    return () => {
      window.removeEventListener("storage", handleStorage)
    }
  }, [])

  return {
    state,
    isHydrated,
    upsertOpportunity,
    upsertIntakeReview,
    archiveOpportunity,
    saveIntakeReviewDraft,
    completeIntakeReview,
    saveComplianceRequirementReview,
    completeComplianceReview,
    saveAssessmentItems,
    saveAssessmentDecision,
    upsertAssessmentTask,
    deleteAssessmentTask,
    saveSubmissionApproval,
    saveSubmissionChecklistItem,
    markOpportunityReadyForSubmission,
    recordOpportunitySubmission,
    stageDemoTenderUpload,
  }
}
