import { z } from "zod"

import { assessmentCategoryIds } from "@/lib/assessment-scoring"
import {
  complianceDocumentCategories,
  complianceDocumentFileTypes,
  complianceDocumentTypes,
} from "@/lib/compliance-options"
import {
  assessmentItemStatuses,
  assessmentRiskLevels,
  bidTaskDepartments,
  bidTaskPriorities,
  bidTaskStatuses,
  managementDecisionStatuses,
} from "@/lib/opportunity-options"
import {
  currencyCodes,
  opportunityOwners,
  opportunityStages,
  procurementCategories,
  tenderSources,
} from "@/lib/mock-data"
import {
  submissionApprovalIds,
  submissionApprovalStatuses,
  submissionChecklistItemIds,
} from "@/lib/submission-readiness"

/**
 * Shared Zod contracts for the HTTP API.
 *
 * The route handlers validate every request body with these schemas, and the
 * HTTP repository parses every response with the same schemas. The modules
 * imported here hold plain constants and types; they contain no browser state.
 */

export const opportunityStatuses = ["active", "archived"] as const
export type OpportunityStatus = (typeof opportunityStatuses)[number]

export const resourceIdSchema = z.string().min(1).max(200)
const idSchema = resourceIdSchema
const shortText = z.string().max(500)
const mediumText = z.string().max(2000)
const longText = z.string().max(10000)
const dateLikeText = z.string().max(60)
const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected a YYYY-MM-DD date")
const percentageSchema = z.number().min(0).max(100)

const intakeDocumentSchema = z.object({
  fileName: shortText,
  fileType: shortText,
  uploadSource: shortText,
  uploadedDate: dateLikeText,
  previewPath: mediumText,
  pageCount: z.number().int().min(0).max(100000),
})

const tenderLotSchema = z.object({
  id: idSchema,
  lotNumber: shortText,
  projectTitle: longText,
  location: mediumText,
})

const eligibilityRequirementSchema = z.object({
  id: idSchema,
  label: shortText,
  mandatory: z.boolean(),
  notes: longText,
})

export const tenderIntakeReviewSchema = z.object({
  opportunityId: idSchema,
  document: intakeDocumentSchema,
  status: z.enum(["In progress", "Complete"]),
  stage: z.enum(["Intake Review", "Assessment"]),
  readiness: percentageSchema,
  completionPercentage: percentageSchema,
  tenderIdentity: z.object({
    tenderTitle: shortText,
    procuringAgency: shortText,
    tenderReference: shortText,
    procurementType: mediumText,
    source: shortText,
  }),
  importantDates: z.object({
    publicationDate: dateLikeText,
    collectionDeadline: dateLikeText,
    submissionDeadline: dateLikeText,
    bidOpeningDate: dateLikeText,
  }),
  projectInformation: z.object({
    category: shortText,
    description: longText,
    projectLocation: mediumText,
    estimatedValue: shortText,
    currency: z.enum(currencyCodes),
  }),
  lots: z.array(tenderLotSchema).max(500),
  tenderCostsAndSecurity: z.object({
    tenderDocumentFee: shortText,
    bidSecurityRequired: z.boolean(),
    bidSecurityAmountOrPercentage: shortText,
  }),
  submissionInstructions: z.object({
    submissionMethod: mediumText,
    submissionAddress: longText,
    numberOfEnvelopes: shortText,
    numberOfHardCopies: shortText,
    softCopyRequired: z.boolean(),
    packagingNotes: longText,
  }),
  eligibilityRequirements: z.array(eligibilityRequirementSchema).max(500),
})

const complianceRequirementOverrideSchema = z.object({
  requirementId: idSchema,
  selectedDocumentId: idSchema.nullable(),
  linkedDocumentId: idSchema.nullable(),
  statusOverride: z.enum(["Not Applicable"]).nullable(),
  notApplicableReason: longText,
  notes: longText,
  updatedAt: dateLikeText,
})

export const opportunityComplianceReviewSchema = z.object({
  opportunityId: idSchema,
  status: z.enum(["In progress", "Complete"]),
  completedAt: dateLikeText.nullable(),
  lastUpdated: dateLikeText,
  requirementOverrides: z
    .array(complianceRequirementOverrideSchema)
    .max(1000),
})

const assessmentItemSchema = z.object({
  categoryId: z.enum(assessmentCategoryIds),
  score: z.number().int().min(0).max(5),
  notes: longText,
  riskLevel: z.enum(assessmentRiskLevels),
  reviewer: z.enum(opportunityOwners),
  status: z.enum(assessmentItemStatuses),
  updatedAt: dateLikeText,
})

const assessmentDecisionSchema = z.object({
  status: z.enum(managementDecisionStatuses),
  reason: longText,
  decisionMaker: z.enum(opportunityOwners).or(z.literal("")),
  decisionDate: dateLikeText,
})

const assessmentTaskSchema = z.object({
  id: idSchema,
  title: shortText,
  description: longText,
  owner: z.enum(opportunityOwners),
  department: z.enum(bidTaskDepartments),
  dueDate: dateLikeText,
  priority: z.enum(bidTaskPriorities),
  relatedRequirement: shortText,
  status: z.enum(bidTaskStatuses),
  createdAt: dateLikeText,
  updatedAt: dateLikeText,
})

export const opportunityAssessmentSchema = z.object({
  opportunityId: idSchema,
  lastUpdated: dateLikeText,
  items: z.array(assessmentItemSchema).max(100),
  decision: assessmentDecisionSchema,
  tasks: z.array(assessmentTaskSchema).max(2000),
})

const submissionApprovalSchema = z.object({
  id: z.enum(submissionApprovalIds),
  status: z.enum(submissionApprovalStatuses),
  reviewerName: shortText,
  reviewDate: dateLikeText,
  notes: longText,
  updatedAt: dateLikeText,
})

const submissionChecklistItemSchema = z.object({
  id: z.enum(submissionChecklistItemIds),
  required: z.boolean(),
  completed: z.boolean(),
  owner: z.enum(opportunityOwners),
  notes: longText,
  updatedAt: dateLikeText,
})

const recordedSubmissionSchema = z.object({
  submissionMethod: mediumText,
  submittedBy: mediumText,
  submissionDate: dateLikeText,
  submissionTime: dateLikeText,
  receivingOfficer: mediumText,
  acknowledgementNumber: mediumText,
  submissionNotes: longText,
  receiptFilename: mediumText,
  photographFilename: mediumText,
  recordedAt: dateLikeText,
})

export const opportunitySubmissionSchema = z.object({
  opportunityId: idSchema,
  lastUpdated: dateLikeText,
  approvals: z.array(submissionApprovalSchema).max(50),
  checklistItems: z.array(submissionChecklistItemSchema).max(200),
  readyMarkedAt: dateLikeText.nullable(),
  submission: recordedSubmissionSchema.nullable(),
})

export const opportunitySchema = z.object({
  id: idSchema,
  reference: shortText,
  title: shortText,
  agency: shortText,
  lotNumber: shortText.optional(),
  category: z.enum(procurementCategories),
  source: z.enum(tenderSources),
  publicationDate: isoDateSchema,
  deadline: isoDateSchema.optional(),
  submittedAt: isoDateSchema.optional(),
  stage: z.enum(opportunityStages),
  readiness: percentageSchema,
  owner: z.enum(opportunityOwners),
  estimatedValue: z.number().finite().min(0),
  currency: z.enum(currencyCodes),
  value: shortText,
  location: shortText,
  lastUpdated: isoDateSchema,
  uploadedFileName: shortText.optional(),
  isTemporary: z.boolean().optional(),
  description: longText,
})

export const opportunityRecordSchema = z.object({
  opportunity: opportunitySchema,
  intakeReview: tenderIntakeReviewSchema.nullable(),
  complianceReview: opportunityComplianceReviewSchema.nullable(),
  assessment: opportunityAssessmentSchema.nullable(),
  submission: opportunitySubmissionSchema.nullable(),
})

const complianceDocumentFieldsSchema = z.object({
  documentType: z.enum(complianceDocumentTypes),
  documentName: shortText,
  category: z.enum(complianceDocumentCategories),
  certificateNumber: shortText,
  issuingAuthority: shortText,
  issueDate: isoDateSchema.nullable(),
  expiryDate: isoDateSchema.nullable(),
  notes: longText,
  fileName: shortText.nullable(),
  fileType: z.enum(complianceDocumentFileTypes).nullable(),
})

export const complianceDocumentInputSchema =
  complianceDocumentFieldsSchema.extend({
    documentId: idSchema.optional(),
  })

export const complianceDocumentRecordSchema =
  complianceDocumentFieldsSchema.extend({
    id: idSchema,
    reviewState: z.enum(["Under Review"]).nullable(),
    lastUpdated: isoDateSchema,
    createdAt: isoDateSchema,
  })

export const opportunityListResponseSchema = z.object({
  opportunities: z.array(opportunityRecordSchema),
})

export const opportunityResponseSchema = z.object({
  opportunity: opportunityRecordSchema,
})

export const complianceDocumentListResponseSchema = z.object({
  documents: z.array(complianceDocumentRecordSchema),
})

export const complianceDocumentResponseSchema = z.object({
  document: complianceDocumentRecordSchema,
})

export const errorResponseSchema = z.object({
  error: z.string(),
  issues: z
    .array(
      z.object({
        path: z.string(),
        message: z.string(),
      })
    )
    .optional(),
})

export const healthResponseSchema = z.object({
  status: z.string(),
  db: z.string(),
})

export type OpportunityRecord = z.infer<typeof opportunityRecordSchema>
export type OpportunityComplianceReviewPayload = z.infer<
  typeof opportunityComplianceReviewSchema
>
export type OpportunityAssessmentPayload = z.infer<
  typeof opportunityAssessmentSchema
>
export type OpportunitySubmissionPayload = z.infer<
  typeof opportunitySubmissionSchema
>
export type ComplianceDocumentInputPayload = z.infer<
  typeof complianceDocumentInputSchema
>
export type ComplianceDocumentRecordPayload = z.infer<
  typeof complianceDocumentRecordSchema
>
export type ApiErrorResponse = z.infer<typeof errorResponseSchema>
