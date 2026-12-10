import { assessmentCategories } from "@/lib/assessment-scoring"
import type {
  ComplianceRequirementReviewUpdate,
  DemoOpportunityUpdateResult,
  DemoTenderUploadInput,
  OpportunityAssessmentDecisionUpdate,
  OpportunityAssessmentItem,
  OpportunityAssessmentRecord,
  OpportunityAssessmentTask,
  OpportunityAssessmentTaskUpdate,
  OpportunityComplianceReviewRecord,
  OpportunitySubmissionApproval,
  OpportunitySubmissionApprovalUpdate,
  OpportunitySubmissionChecklistItem,
  OpportunitySubmissionChecklistItemUpdate,
  OpportunitySubmissionRecord,
  OpportunitySubmissionRecordInput,
  TenderIntakeReviewDraftValues,
} from "@/lib/data/domain"
import type { OpportunityWorkflowState } from "@/lib/data/repository"
import { createIntakeReviewForOpportunity } from "@/lib/intake-review-defaults"
import type {
  CurrencyCode,
  Opportunity,
  OpportunityOwner,
  ProcurementCategory,
  TenderIntakeReview,
  TenderSource,
} from "@/lib/mock-data"
import {
  currencyCodes,
  procurementCategories,
  riversStateTenderIntakeReview,
  riversStateTenderOpportunityId,
  tenderSources,
} from "@/lib/mock-data"
import {
  getOpportunityStageTransition,
  type ManagementDecisionOutcome,
} from "@/lib/opportunity-workflow"
import {
  arePrerequisiteApprovalsApproved,
  areRequiredApprovalsApproved,
  areRequiredChecklistItemsCompleted,
  getSubmissionChecklistRequired,
  submissionApprovalDefinitions,
  submissionChecklistDefinitions,
} from "@/lib/submission-readiness"
import type { OpportunityRecord } from "@/lib/api/schemas"

/**
 * Pure workflow reducers for API mode.
 *
 * The HTTP repository cannot mutate a server database directly, so it applies
 * the same workflow rules that the demo store applies locally and sends the
 * changed opportunity record to `PUT /api/opportunities/:id`. Every rule used
 * here (stage transitions, approval gates, checklist gates, intake defaults)
 * comes from the shared pure modules in `src/lib`.
 */

export type WorkflowUpdate = {
  state: OpportunityWorkflowState
  result: DemoOpportunityUpdateResult
}

function getDateInputValue(date: Date) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, "0")
  const day = `${date.getDate()}`.padStart(2, "0")

  return `${year}-${month}-${day}`
}

function today() {
  return getDateInputValue(new Date())
}

function findOpportunity(
  state: OpportunityWorkflowState,
  opportunityId: string
): Opportunity | null {
  return (
    state.opportunities.find((opportunity) => opportunity.id === opportunityId) ??
    null
  )
}

function upsertByOpportunityId<T extends { opportunityId: string }>(
  records: readonly T[],
  record: T
): T[] {
  return [
    record,
    ...records.filter((item) => item.opportunityId !== record.opportunityId),
  ]
}

function unchanged(
  state: OpportunityWorkflowState,
  lastUpdated: string
): WorkflowUpdate {
  return { state, result: { lastUpdated } }
}

function getProcurementCategory(value: string): ProcurementCategory {
  return (procurementCategories as readonly string[]).includes(value)
    ? (value as ProcurementCategory)
    : "Unclassified"
}

function getTenderSource(value: string): TenderSource {
  return (tenderSources as readonly string[]).includes(value)
    ? (value as TenderSource)
    : "State Procurement Notice"
}

function getCurrencyCode(value: string): CurrencyCode {
  return (currencyCodes as readonly string[]).includes(value)
    ? (value as CurrencyCode)
    : "NGN"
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

function getSubmissionDeadlineDate(value: string) {
  return value.includes("T") ? value.split("T")[0] : value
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
    ...baseReview,
    document: { ...baseReview.document },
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
  const completedTransition = getOpportunityStageTransition(
    opportunity.stage,
    { type: "intake-review-completed" }
  )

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
    stage:
      complete && completedTransition
        ? completedTransition.stage
        : opportunity.stage,
    readiness:
      complete && completedTransition
        ? (completedTransition.readiness ?? opportunity.readiness)
        : opportunity.readiness,
    currency,
    estimatedValue: getNumericEstimatedValue(values.estimatedValue),
    value: getOpportunityValueLabel(values.estimatedValue, currency),
    location: values.projectLocation.trim() || opportunity.location,
    lastUpdated,
    description: values.description.trim() || opportunity.description,
    isTemporary: complete ? false : opportunity.isTemporary,
  }
}

function applyIntakeReview(
  state: OpportunityWorkflowState,
  opportunityId: string,
  values: TenderIntakeReviewDraftValues,
  options: { complete: boolean; completionPercentage: number }
): WorkflowUpdate {
  const lastUpdated = today()
  const opportunity = findOpportunity(state, opportunityId)

  if (!opportunity) {
    return unchanged(state, lastUpdated)
  }

  const baseReview =
    state.intakeReviews.find(
      (review) => review.opportunityId === opportunityId
    ) ?? createIntakeReviewForOpportunity(opportunity)
  const nextReview = createReviewFromValues({
    baseReview,
    values,
    status: options.complete ? "Complete" : baseReview.status,
    stage: options.complete ? "Assessment" : baseReview.stage,
    readiness: options.complete ? 20 : baseReview.readiness,
    completionPercentage: options.complete ? 100 : options.completionPercentage,
  })
  const nextOpportunity = updateOpportunityFromReviewValues({
    opportunity,
    values,
    lastUpdated,
    complete: options.complete,
  })

  return {
    state: {
      ...state,
      intakeReviews: upsertByOpportunityId(state.intakeReviews, nextReview),
      opportunities: state.opportunities.map((item) =>
        item.id === opportunityId ? nextOpportunity : item
      ),
    },
    result: { lastUpdated },
  }
}

export function applyIntakeReviewDraft(
  state: OpportunityWorkflowState,
  opportunityId: string,
  values: TenderIntakeReviewDraftValues,
  completionPercentage: number
): WorkflowUpdate {
  return applyIntakeReview(state, opportunityId, values, {
    complete: false,
    completionPercentage,
  })
}

export function applyIntakeReviewComplete(
  state: OpportunityWorkflowState,
  opportunityId: string,
  values: TenderIntakeReviewDraftValues
): WorkflowUpdate {
  return applyIntakeReview(state, opportunityId, values, {
    complete: true,
    completionPercentage: 100,
  })
}

export function applyComplianceRequirementReview(
  state: OpportunityWorkflowState,
  opportunityId: string,
  update: ComplianceRequirementReviewUpdate
): WorkflowUpdate {
  const lastUpdated = today()
  const existingReview = state.complianceReviews.find(
    (review) => review.opportunityId === opportunityId
  )
  const review: OpportunityComplianceReviewRecord = existingReview ?? {
    opportunityId,
    status: "In progress",
    completedAt: null,
    lastUpdated,
    requirementOverrides: [],
  }
  const existingOverride = review.requirementOverrides.find(
    (override) => override.requirementId === update.requirementId
  ) ?? {
    requirementId: update.requirementId,
    selectedDocumentId: null,
    linkedDocumentId: null,
    statusOverride: null,
    notApplicableReason: "",
    notes: "",
    updatedAt: lastUpdated,
  }
  const nextOverride = {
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
    ...review,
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
    state: {
      ...state,
      complianceReviews: upsertByOpportunityId(
        state.complianceReviews,
        nextReview
      ),
    },
    result: { lastUpdated },
  }
}

export function applyComplianceReviewComplete(
  state: OpportunityWorkflowState,
  opportunityId: string
): WorkflowUpdate {
  const lastUpdated = today()
  const existingReview = state.complianceReviews.find(
    (review) => review.opportunityId === opportunityId
  )
  const nextReview: OpportunityComplianceReviewRecord = {
    ...(existingReview ?? {
      opportunityId,
      status: "In progress",
      completedAt: null,
      lastUpdated,
      requirementOverrides: [],
    }),
    status: "Complete",
    completedAt: lastUpdated,
    lastUpdated,
  }

  return {
    state: {
      ...state,
      complianceReviews: upsertByOpportunityId(
        state.complianceReviews,
        nextReview
      ),
      opportunities: state.opportunities.map((opportunity) =>
        opportunity.id === opportunityId
          ? { ...opportunity, readiness: 40, lastUpdated }
          : opportunity
      ),
    },
    result: { lastUpdated },
  }
}

function createEmptyAssessment(
  opportunityId: string,
  lastUpdated: string
): OpportunityAssessmentRecord {
  return {
    opportunityId,
    lastUpdated,
    items: [],
    decision: {
      status: "Undecided",
      reason: "",
      decisionMaker: "",
      decisionDate: "",
    },
    tasks: [],
  }
}

function getAssessment(
  state: OpportunityWorkflowState,
  opportunityId: string,
  lastUpdated: string
): OpportunityAssessmentRecord {
  return (
    state.assessments.find(
      (assessment) => assessment.opportunityId === opportunityId
    ) ?? createEmptyAssessment(opportunityId, lastUpdated)
  )
}

export function applyAssessmentItems(
  state: OpportunityWorkflowState,
  opportunityId: string,
  items: readonly OpportunityAssessmentItem[]
): WorkflowUpdate {
  const lastUpdated = today()
  const assessment = getAssessment(state, opportunityId, lastUpdated)
  const itemByCategoryId = new Map(
    items.map((item) => [
      item.categoryId,
      {
        ...item,
        score: Math.min(5, Math.max(0, Math.round(item.score))),
        notes: item.notes.trim(),
        updatedAt: lastUpdated,
      },
    ])
  )
  const nextAssessment: OpportunityAssessmentRecord = {
    ...assessment,
    lastUpdated,
    items: assessmentCategories.map((category) => {
      const item = itemByCategoryId.get(category.id)

      return (
        item ?? {
          categoryId: category.id,
          score: 0,
          notes: "",
          riskLevel: "Medium",
          reviewer: "Unassigned" as OpportunityOwner,
          status: "Not Started",
          updatedAt: lastUpdated,
        }
      )
    }),
  }

  return {
    state: {
      ...state,
      assessments: upsertByOpportunityId(state.assessments, nextAssessment),
    },
    result: { lastUpdated },
  }
}

export function applyAssessmentDecision(
  state: OpportunityWorkflowState,
  opportunityId: string,
  decision: OpportunityAssessmentDecisionUpdate
): WorkflowUpdate {
  const lastUpdated = today()
  const assessment = getAssessment(state, opportunityId, lastUpdated)
  const nextAssessment: OpportunityAssessmentRecord = {
    ...assessment,
    lastUpdated,
    decision: {
      status: decision.status,
      reason: decision.reason.trim(),
      decisionMaker: decision.decisionMaker,
      decisionDate: decision.decisionDate,
    },
  }

  return {
    state: {
      ...state,
      assessments: upsertByOpportunityId(state.assessments, nextAssessment),
      opportunities: state.opportunities.map((opportunity) => {
        if (opportunity.id !== opportunityId) {
          return opportunity
        }

        const transition = getOpportunityStageTransition(opportunity.stage, {
          type: "management-decision",
          decision: decision.status as ManagementDecisionOutcome,
        })

        return transition
          ? {
              ...opportunity,
              stage: transition.stage,
              readiness: transition.readiness ?? opportunity.readiness,
              lastUpdated,
            }
          : opportunity
      }),
    },
    result: { lastUpdated },
  }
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

export function applyAssessmentTaskUpsert(
  state: OpportunityWorkflowState,
  opportunityId: string,
  task: OpportunityAssessmentTaskUpdate
): WorkflowUpdate {
  const lastUpdated = today()
  const assessment = getAssessment(state, opportunityId, lastUpdated)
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
    ...assessment,
    lastUpdated,
    tasks: existingTask
      ? assessment.tasks.map((item) => (item.id === taskId ? nextTask : item))
      : [nextTask, ...assessment.tasks],
  }

  return {
    state: {
      ...state,
      assessments: upsertByOpportunityId(state.assessments, nextAssessment),
    },
    result: { lastUpdated },
  }
}

export function applyAssessmentTaskDelete(
  state: OpportunityWorkflowState,
  opportunityId: string,
  taskId: string
): WorkflowUpdate {
  const lastUpdated = today()
  const assessment = getAssessment(state, opportunityId, lastUpdated)
  const nextAssessment: OpportunityAssessmentRecord = {
    ...assessment,
    lastUpdated,
    tasks: assessment.tasks.filter((task) => task.id !== taskId),
  }

  return {
    state: {
      ...state,
      assessments: upsertByOpportunityId(state.assessments, nextAssessment),
    },
    result: { lastUpdated },
  }
}

function createDefaultApproval(
  definition: (typeof submissionApprovalDefinitions)[number],
  lastUpdated: string
): OpportunitySubmissionApproval {
  return {
    id: definition.id,
    status: "Pending",
    reviewerName: definition.defaultReviewerName,
    reviewDate: "",
    notes: "",
    updatedAt: lastUpdated,
  }
}

function createDefaultChecklistItem(
  definition: (typeof submissionChecklistDefinitions)[number],
  lastUpdated: string,
  review: TenderIntakeReview | undefined
): OpportunitySubmissionChecklistItem {
  return {
    id: definition.id,
    required: getSubmissionChecklistRequired(definition, review),
    completed: false,
    owner: definition.defaultOwner,
    notes: "",
    updatedAt: lastUpdated,
  }
}

function getSubmission(
  state: OpportunityWorkflowState,
  opportunityId: string,
  lastUpdated: string
): OpportunitySubmissionRecord {
  const review = state.intakeReviews.find(
    (item) => item.opportunityId === opportunityId
  )
  const existing = state.submissions.find(
    (item) => item.opportunityId === opportunityId
  )
  const base: OpportunitySubmissionRecord = existing ?? {
    opportunityId,
    lastUpdated,
    approvals: [],
    checklistItems: [],
    readyMarkedAt: null,
    submission: null,
  }

  return {
    ...base,
    approvals: submissionApprovalDefinitions.map((definition) => {
      const approval = base.approvals.find(
        (item) => item.id === definition.id
      )

      return approval
        ? { ...approval }
        : createDefaultApproval(definition, lastUpdated)
    }),
    checklistItems: submissionChecklistDefinitions.map((definition) => {
      const item = base.checklistItems.find(
        (entry) => entry.id === definition.id
      )

      return item
        ? {
            ...item,
            required: getSubmissionChecklistRequired(definition, review),
          }
        : createDefaultChecklistItem(definition, lastUpdated, review)
    }),
  }
}

function withReopenedApprovalStage(
  state: OpportunityWorkflowState,
  opportunityId: string,
  lastUpdated: string
): Opportunity[] {
  return state.opportunities.map((opportunity) => {
    if (opportunity.id !== opportunityId) {
      return opportunity
    }

    const transition = getOpportunityStageTransition(opportunity.stage, {
      type: "approval-reopened",
    })

    return transition
      ? {
          ...opportunity,
          stage: transition.stage,
          readiness: transition.readiness ?? opportunity.readiness,
          lastUpdated,
        }
      : opportunity
  })
}

export function applySubmissionApproval(
  state: OpportunityWorkflowState,
  opportunityId: string,
  update: OpportunitySubmissionApprovalUpdate
): WorkflowUpdate {
  const lastUpdated = today()
  const submission = getSubmission(state, opportunityId, lastUpdated)

  if (update.status === "Rejected" && update.notes.trim().length === 0) {
    return unchanged(state, lastUpdated)
  }

  if (
    update.id === "managing-director" &&
    update.status !== "Pending" &&
    !arePrerequisiteApprovalsApproved(submission.approvals)
  ) {
    return unchanged(state, lastUpdated)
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
      ? { ...item, completed: true, updatedAt: lastUpdated }
      : item
  )
  const nextSubmission: OpportunitySubmissionRecord = {
    ...submission,
    lastUpdated,
    approvals: submission.approvals.map((approval) =>
      approval.id === update.id ? nextApproval : approval
    ),
    checklistItems: nextChecklistItems,
    readyMarkedAt:
      update.status === "Approved" ? submission.readyMarkedAt : null,
  }

  return {
    state: {
      ...state,
      submissions: upsertByOpportunityId(state.submissions, nextSubmission),
      opportunities:
        update.status === "Approved"
          ? state.opportunities
          : withReopenedApprovalStage(state, opportunityId, lastUpdated),
    },
    result: { lastUpdated },
  }
}

export function applySubmissionChecklistItem(
  state: OpportunityWorkflowState,
  opportunityId: string,
  update: OpportunitySubmissionChecklistItemUpdate
): WorkflowUpdate {
  const lastUpdated = today()
  const submission = getSubmission(state, opportunityId, lastUpdated)
  const nextSubmission: OpportunitySubmissionRecord = {
    ...submission,
    lastUpdated,
    checklistItems: submission.checklistItems.map((item) =>
      item.id === update.id
        ? {
            ...item,
            completed: update.completed ?? item.completed,
            owner: update.owner ?? item.owner,
            notes: update.notes === undefined ? item.notes : update.notes.trim(),
            updatedAt: lastUpdated,
          }
        : item
    ),
    readyMarkedAt:
      update.completed === false ? null : submission.readyMarkedAt,
  }

  return {
    state: {
      ...state,
      submissions: upsertByOpportunityId(state.submissions, nextSubmission),
      opportunities:
        update.completed === false
          ? withReopenedApprovalStage(state, opportunityId, lastUpdated)
          : state.opportunities,
    },
    result: { lastUpdated },
  }
}

export function applySubmissionReady(
  state: OpportunityWorkflowState,
  opportunityId: string
): WorkflowUpdate {
  const lastUpdated = today()
  const submission = getSubmission(state, opportunityId, lastUpdated)

  if (
    !areRequiredApprovalsApproved(submission.approvals) ||
    !areRequiredChecklistItemsCompleted(submission.checklistItems)
  ) {
    return unchanged(state, lastUpdated)
  }

  const nextSubmission: OpportunitySubmissionRecord = {
    ...submission,
    lastUpdated,
    readyMarkedAt: lastUpdated,
  }

  return {
    state: {
      ...state,
      submissions: upsertByOpportunityId(state.submissions, nextSubmission),
      opportunities: state.opportunities.map((opportunity) => {
        if (opportunity.id !== opportunityId) {
          return opportunity
        }

        const transition = getOpportunityStageTransition(opportunity.stage, {
          type: "submission-ready",
        })

        return transition
          ? {
              ...opportunity,
              stage: transition.stage,
              readiness: transition.readiness ?? opportunity.readiness,
              lastUpdated,
            }
          : opportunity
      }),
    },
    result: { lastUpdated },
  }
}

export function applySubmissionRecorded(
  state: OpportunityWorkflowState,
  opportunityId: string,
  input: OpportunitySubmissionRecordInput
): WorkflowUpdate {
  const lastUpdated = today()
  const submission = getSubmission(state, opportunityId, lastUpdated)

  if (
    !areRequiredApprovalsApproved(submission.approvals) ||
    !areRequiredChecklistItemsCompleted(submission.checklistItems)
  ) {
    return unchanged(state, lastUpdated)
  }

  const nextSubmission: OpportunitySubmissionRecord = {
    ...submission,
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
    state: {
      ...state,
      submissions: upsertByOpportunityId(state.submissions, nextSubmission),
      opportunities: state.opportunities.map((opportunity) => {
        if (opportunity.id !== opportunityId) {
          return opportunity
        }

        const transition = getOpportunityStageTransition(opportunity.stage, {
          type: "submission-recorded",
        })

        return transition
          ? {
              ...opportunity,
              stage: transition.stage,
              readiness: transition.readiness ?? opportunity.readiness,
              submittedAt: input.submissionDate,
              lastUpdated,
            }
          : opportunity
      }),
    },
    result: { lastUpdated },
  }
}

export type TenderUploadUpdate = WorkflowUpdate & {
  record: OpportunityRecord
}

/**
 * Stage the bundled Rivers State tender demo. File bytes still never leave the
 * browser; this records the filename and the reviewed demo intake values only.
 */
export function applyTenderUpload(
  state: OpportunityWorkflowState,
  upload: DemoTenderUploadInput
): TenderUploadUpdate {
  const uploadedDate = today()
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
    ...riversStateTenderIntakeReview,
    document: {
      ...riversStateTenderIntakeReview.document,
      fileName: upload.fileName,
      uploadSource: upload.source,
      uploadedDate,
    },
    status: "In progress",
    stage: "Intake Review",
    readiness: 0,
    completionPercentage: 92,
  }
  // Re-uploading the tender must not wipe workflow state that is already
  // stored for this opportunity.
  const record: OpportunityRecord = {
    opportunity,
    intakeReview: review,
    complianceReview:
      state.complianceReviews.find(
        (item) => item.opportunityId === riversStateTenderOpportunityId
      ) ?? null,
    assessment:
      state.assessments.find(
        (item) => item.opportunityId === riversStateTenderOpportunityId
      ) ?? null,
    submission:
      state.submissions.find(
        (item) => item.opportunityId === riversStateTenderOpportunityId
      ) ?? null,
  }

  return {
    state: {
      ...state,
      opportunities: [
        opportunity,
        ...state.opportunities.filter(
          (item) => item.id !== riversStateTenderOpportunityId
        ),
      ],
      intakeReviews: upsertByOpportunityId(state.intakeReviews, review),
    },
    result: { lastUpdated: uploadedDate },
    record,
  }
}
