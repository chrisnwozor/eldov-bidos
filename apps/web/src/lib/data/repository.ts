import type {
  ComplianceDocumentInput,
  ComplianceDocumentRecord,
  DemoOpportunityStoreState,
  DemoOpportunityUpdateResult,
  DemoTenderUploadInput,
  Opportunity,
  OpportunityAssessmentDecisionUpdate,
  OpportunityAssessmentItem,
  OpportunityAssessmentTaskUpdate,
  OpportunityComplianceReviewRecord,
  OpportunitySubmissionApprovalUpdate,
  OpportunitySubmissionChecklistItemUpdate,
  OpportunitySubmissionRecordInput,
  TenderIntakeReview,
  TenderIntakeReviewDraftValues,
} from "@/lib/data/domain"
import type { ComplianceRequirementReviewUpdate } from "@/lib/data/domain"

/**
 * Data-access contract for Eldov BidOS.
 *
 * The UI reads snapshots through the subscribe/getSnapshot pair and writes
 * through the async methods. The current implementation stores data in the
 * browser (demo mode). A future HTTP implementation implements the same
 * interface, and only `@/lib/data/index.ts` changes.
 *
 * Snapshot reads are intentionally synchronous so React can render the current
 * cached state. Writes must always go through the async methods.
 */
export type RepositoryConnection<TState> = {
  /** Load the first snapshot. Safe to call more than once. */
  initialize(): Promise<void>
  subscribe(listener: () => void): () => void
  getSnapshot(): TState
  getServerSnapshot(): TState
  getIsHydrated(): boolean
  getIsHydratedServer(): boolean
}

export type OpportunityRepository = RepositoryConnection<DemoOpportunityStoreState> & {
  // Opportunity CRUD
  list(): Promise<Opportunity[]>
  get(id: string): Promise<Opportunity | null>
  create(opportunity: Opportunity): Promise<Opportunity>
  update(opportunity: Opportunity): Promise<Opportunity>
  delete(id: string): Promise<void>

  // Intake review
  getIntakeReview(opportunityId: string): Promise<TenderIntakeReview | null>
  saveIntakeReviewDraft(
    opportunityId: string,
    values: TenderIntakeReviewDraftValues,
    completionPercentage: number
  ): Promise<DemoOpportunityUpdateResult>
  completeIntakeReview(
    opportunityId: string,
    values: TenderIntakeReviewDraftValues
  ): Promise<DemoOpportunityUpdateResult>
  stageTenderUpload(input: DemoTenderUploadInput): Promise<void>

  // Compliance review
  saveComplianceRequirementReview(
    opportunityId: string,
    update: ComplianceRequirementReviewUpdate
  ): Promise<DemoOpportunityUpdateResult>
  completeComplianceReview(
    opportunityId: string
  ): Promise<DemoOpportunityUpdateResult>

  // Assessment, tasks and decision
  saveAssessmentItems(
    opportunityId: string,
    items: readonly OpportunityAssessmentItem[]
  ): Promise<DemoOpportunityUpdateResult>
  saveAssessmentDecision(
    opportunityId: string,
    decision: OpportunityAssessmentDecisionUpdate
  ): Promise<DemoOpportunityUpdateResult>
  upsertAssessmentTask(
    opportunityId: string,
    task: OpportunityAssessmentTaskUpdate
  ): Promise<DemoOpportunityUpdateResult>
  deleteAssessmentTask(
    opportunityId: string,
    taskId: string
  ): Promise<DemoOpportunityUpdateResult>

  // Approvals, checklist and submission
  saveSubmissionApproval(
    opportunityId: string,
    update: OpportunitySubmissionApprovalUpdate
  ): Promise<DemoOpportunityUpdateResult>
  saveSubmissionChecklistItem(
    opportunityId: string,
    update: OpportunitySubmissionChecklistItemUpdate
  ): Promise<DemoOpportunityUpdateResult>
  markReadyForSubmission(
    opportunityId: string
  ): Promise<DemoOpportunityUpdateResult>
  recordSubmission(
    opportunityId: string,
    input: OpportunitySubmissionRecordInput
  ): Promise<DemoOpportunityUpdateResult>

  // Read helper for workflow pages
  getComplianceReview(
    opportunityId: string
  ): Promise<OpportunityComplianceReviewRecord | null>
}

export type ComplianceDocumentRepository = RepositoryConnection<{
  version: 1
  documents: ComplianceDocumentRecord[]
}> & {
  list(): Promise<ComplianceDocumentRecord[]>
  get(id: string): Promise<ComplianceDocumentRecord | null>
  create(
    input: ComplianceDocumentInput
  ): Promise<ComplianceDocumentRecord>
  update(
    id: string,
    input: ComplianceDocumentInput
  ): Promise<ComplianceDocumentRecord>
  /** Clears the stored file metadata; the document record stays in the vault. */
  delete(id: string): Promise<void>
  getStorageError(): string | null
  getStorageErrorServer(): string | null
}

export type DataRepository = {
  opportunities: OpportunityRepository
  complianceDocuments: ComplianceDocumentRepository
}
