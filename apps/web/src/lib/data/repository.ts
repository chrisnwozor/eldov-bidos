import type {
  ComplianceDocumentInput,
  ComplianceDocumentRecord,
  DemoOpportunityUpdateResult,
  DemoTenderUploadInput,
  Opportunity,
  OpportunityAssessmentDecisionUpdate,
  OpportunityAssessmentItem,
  OpportunityAssessmentRecord,
  OpportunityAssessmentTaskUpdate,
  OpportunityComplianceReviewRecord,
  OpportunitySubmissionApprovalUpdate,
  OpportunitySubmissionChecklistItemUpdate,
  OpportunitySubmissionRecord,
  OpportunitySubmissionRecordInput,
  TenderIntakeReview,
  TenderIntakeReviewDraftValues,
} from "@/lib/data/domain"
import type { ComplianceRequirementReviewUpdate } from "@/lib/data/domain"
import type { ContractRecord } from "@/lib/contracts"
import type { Supplier, SupplierInput } from "@/lib/suppliers"

/**
 * Data-access contract for Eldov BidOS.
 *
 * The UI reads snapshots through the subscribe/getSnapshot pair and writes
 * through the async methods. The current implementation stores data in the
 * browser (demo mode). A future HTTP implementation implements the same
 * interface, and only `@/lib/data/active-repository.ts` changes.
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

/**
 * All workflow records for the signed-in workspace. This is the cache shape the
 * screens render from. An HTTP implementation can fill it from an initial
 * workspace read and keep it fresh after each write.
 */
export type OpportunityWorkflowState = {
  version: 1
  opportunities: Opportunity[]
  /** Archived records stay readable and can be restored. */
  archivedOpportunities: Opportunity[]
  intakeReviews: TenderIntakeReview[]
  complianceReviews: OpportunityComplianceReviewRecord[]
  assessments: OpportunityAssessmentRecord[]
  submissions: OpportunitySubmissionRecord[]
}

export type OpportunityRepository = RepositoryConnection<OpportunityWorkflowState> & {
  // Opportunity CRUD
  list(): Promise<Opportunity[]>
  get(id: string): Promise<Opportunity | null>
  create(opportunity: Opportunity): Promise<Opportunity>
  update(opportunity: Opportunity): Promise<Opportunity>
  /** Archives (soft-deletes) the opportunity. */
  delete(id: string): Promise<void>
  listArchived(): Promise<Opportunity[]>
  restore(id: string): Promise<Opportunity | null>

  // Intake review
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

export type SupplierRepository = RepositoryConnection<{
  version: 1
  suppliers: Supplier[]
}> & {
  list(): Promise<Supplier[]>
  get(id: string): Promise<Supplier | null>
  create(input: SupplierInput): Promise<Supplier>
  update(id: string, input: SupplierInput): Promise<Supplier>
  /** Deactivate, never delete. */
  deactivate(id: string): Promise<void>
  listForOpportunity(opportunityId: string): Promise<Supplier[]>
  linkToOpportunity(opportunityId: string, supplierId: string): Promise<void>
  unlinkFromOpportunity(
    opportunityId: string,
    supplierId: string
  ): Promise<void>
}

export type ContractRepository = RepositoryConnection<{
  version: 1
  contracts: ContractRecord[]
}> & {
  list(): Promise<ContractRecord[]>
  get(id: string): Promise<ContractRecord | null>
  create(record: ContractRecord): Promise<ContractRecord>
  update(id: string, record: ContractRecord): Promise<ContractRecord>
}

export type DataRepository = {
  opportunities: OpportunityRepository
  complianceDocuments: ComplianceDocumentRepository
  suppliers: SupplierRepository
  contracts: ContractRepository
}
