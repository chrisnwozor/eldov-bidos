/**
 * UI-facing domain exports.
 *
 * Pages and components import types, reference lists and pure display helpers
 * from here. Seed records and localStorage stores stay behind the data layer
 * in `@/lib/data`.
 */

export {
  currencyCodes,
  opportunityOwners,
  opportunityStages,
  procurementCategories,
  tenderSources,
  deadlineStatuses,
} from "@/lib/mock-data"
export type {
  AttentionItem,
  AttentionTone,
  CurrencyCode,
  DashboardMetric,
  DeadlineStatus,
  EligibilityRequirement,
  IntakeReviewDocument,
  MetricTone,
  Opportunity,
  OpportunityOwner,
  OpportunityStage,
  ProcurementCategory,
  TenderIntakeReview,
  TenderLot,
  TenderSource,
} from "@/lib/mock-data"

export {
  assessmentCategories,
  assessmentCategoryIds,
} from "@/lib/assessment-scoring"
export type {
  AssessmentCategoryDefinition,
  AssessmentCategoryId,
} from "@/lib/assessment-scoring"

export { managementDecisionOutcomes } from "@/lib/opportunity-workflow"
export type { ManagementDecisionOutcome } from "@/lib/opportunity-workflow"

export {
  submissionApprovalDefinitions,
  submissionApprovalIds,
  submissionApprovalStatuses,
  submissionChecklistDefinitions,
  submissionChecklistItemIds,
} from "@/lib/submission-readiness"
export type {
  SubmissionApprovalDefinition,
  SubmissionApprovalId,
  SubmissionApprovalStatus,
  SubmissionChecklistDefinition,
  SubmissionChecklistItemId,
  SubmissionChecklistRequirementRule,
} from "@/lib/submission-readiness"

export {
  assessmentItemStatuses,
  assessmentRiskLevels,
  bidTaskDepartments,
  bidTaskPriorities,
  bidTaskStatuses,
  complianceMatchStatuses,
  managementDecisionStatuses,
} from "@/lib/demo-opportunity-store"
export type {
  AssessmentItemStatus,
  AssessmentRiskLevel,
  BidTaskDepartment,
  BidTaskPriority,
  BidTaskStatus,
  ComplianceMatchStatus,
  ComplianceRequirementReviewOverride,
  ComplianceRequirementReviewUpdate,
  ComplianceReviewStatus,
  DemoOpportunityUpdateResult,
  DemoTenderUploadInput,
  ManagementDecisionStatus,
  OpportunityAssessmentDecision,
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
  RecordedOpportunitySubmission,
  TenderIntakeReviewDraftValues,
} from "@/lib/demo-opportunity-store"

export {
  contractMilestoneStatuses,
  contractStatuses,
  contractStatusLabels,
  filterContracts,
  formatMoneyMinor,
  getContractEndDays,
  getContractTotals,
  getDefaultContractFilters,
  hasActiveContractFilters,
  isContractEndingWithin,
  milestoneStatusLabels,
  parseMoneyToMinor,
} from "@/lib/contracts"
export type {
  Contract,
  ContractFilters,
  ContractMilestone,
  ContractMilestoneStatus,
  ContractRecord,
  ContractStatus,
  ContractTotals,
} from "@/lib/contracts"

export {
  countActiveSuppliers,
  filterSuppliers,
  getAverageSupplierRating,
  getDefaultSupplierFilters,
  getSupplierRatingLabel,
  hasActiveSupplierFilters,
  supplierCategories,
  supplierStatuses,
} from "@/lib/suppliers"
export type {
  Supplier,
  SupplierCategory,
  SupplierFilters,
  SupplierInput,
  SupplierStatus,
} from "@/lib/suppliers"

export {
  complianceDocumentCategories,
  complianceDocumentStatuses,
  complianceDocumentTypeMetadata,
  complianceDocumentTypes,
  getAcceptedComplianceFileType,
  getComplianceDocumentStatus,
  getComplianceDocumentTypeMetadata,
  getComplianceStatusHelper,
  getDateInputValue,
  getDaysUntilExpiry,
  getToday,
} from "@/lib/demo-compliance-store"
export type {
  ComplianceDocumentCategory,
  ComplianceDocumentFileType,
  ComplianceDocumentInput,
  ComplianceDocumentRecord,
  ComplianceDocumentReviewState,
  ComplianceDocumentSaveResult,
  ComplianceDocumentStatus,
  ComplianceDocumentType,
} from "@/lib/demo-compliance-store"

export {
  calculateAssessmentScore,
  calculateCategoryScore,
  getAssessmentRecommendation,
  getTaskCompletionPercentage,
} from "@/lib/assessment-scoring"
export type {
  AssessmentRecommendation,
  AssessmentRecommendationTone,
} from "@/lib/assessment-scoring"

export {
  countDocumentsNeedingExpiryAttention,
  documentExpiryBucketIds,
  documentExpiryBuckets,
  groupDocumentsByExpiry,
} from "compliance-rules"
export type {
  DocumentExpiryBucketId,
  DocumentExpiryBucketDefinition,
  ExpiringDocumentGroup,
} from "compliance-rules"

export {
  calculateSubmissionSummary,
  getApprovalDefinition,
  getChecklistDefinition,
  getDirectorBlockers,
  getOverallApprovalStatus,
  getReadinessBlockers,
} from "@/lib/submission-readiness"
export type {
  SubmissionReadinessInput,
  SubmissionSummary,
} from "@/lib/submission-readiness"
