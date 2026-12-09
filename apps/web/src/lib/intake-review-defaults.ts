/**
 * Pure helpers that create a blank intake review for an opportunity.
 *
 * Used when a manually added opportunity has no stored intake review yet, so
 * every opportunity can open the intake-review route.
 */

import type { Opportunity, TenderIntakeReview } from "@/lib/mock-data"

export function createIntakeReviewForOpportunity(
  opportunity: Opportunity
): TenderIntakeReview {
  return {
    opportunityId: opportunity.id,
    status: "In progress",
    stage: "Intake Review",
    readiness: opportunity.readiness,
    completionPercentage: 0,
    document: {
      fileName: opportunity.uploadedFileName ?? "",
      fileType: opportunity.uploadedFileName
        ? getFileTypeLabel(opportunity.uploadedFileName)
        : "",
      uploadSource: opportunity.uploadedFileName
        ? "Local staff upload (temporary demo)"
        : "",
      uploadedDate: opportunity.lastUpdated,
      previewPath: "",
      pageCount: 0,
    },
    tenderIdentity: {
      tenderTitle: opportunity.title,
      procuringAgency: opportunity.agency,
      tenderReference: opportunity.reference,
      procurementType: "",
      source: opportunity.source,
    },
    importantDates: {
      publicationDate: opportunity.publicationDate,
      collectionDeadline: "",
      submissionDeadline: opportunity.deadline ?? "",
      bidOpeningDate: "",
    },
    projectInformation: {
      category: opportunity.category,
      description: opportunity.description,
      projectLocation: opportunity.location,
      estimatedValue:
        opportunity.estimatedValue > 0 ? `${opportunity.estimatedValue}` : "",
      currency: opportunity.currency,
    },
    lots: [],
    tenderCostsAndSecurity: {
      tenderDocumentFee: "",
      bidSecurityRequired: false,
      bidSecurityAmountOrPercentage: "",
    },
    submissionInstructions: {
      submissionMethod: "",
      submissionAddress: "",
      numberOfEnvelopes: "",
      numberOfHardCopies: "",
      softCopyRequired: false,
      packagingNotes: "",
    },
    eligibilityRequirements: [],
  }
}

function getFileTypeLabel(fileName: string) {
  const extension = fileName.split(".").pop()?.toLowerCase()

  if (extension === "pdf") {
    return "PDF document"
  }

  if (extension === "png") {
    return "PNG image"
  }

  if (extension === "jpg" || extension === "jpeg") {
    return "JPEG image"
  }

  return "Document"
}
