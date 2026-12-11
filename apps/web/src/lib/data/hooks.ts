"use client"

import { useEffect, useSyncExternalStore } from "react"

import { dataRepository } from "@/lib/data/active-repository"
import type {
  ComplianceDocumentInput,
  ComplianceDocumentSaveResult,
} from "@/lib/data/domain"

/**
 * Read the shared opportunity state and write through the repository.
 * Components must not import the demo stores or seed data directly.
 */
export function useOpportunities() {
  const repository = dataRepository.opportunities
  const state = useSyncExternalStore(
    repository.subscribe,
    repository.getSnapshot,
    repository.getServerSnapshot
  )
  const isHydrated = useSyncExternalStore(
    repository.subscribe,
    repository.getIsHydrated,
    repository.getIsHydratedServer
  )

  useEffect(() => {
    void repository.initialize()
  }, [repository])

  return {
    state,
    isHydrated,
    createOpportunity: repository.create,
    updateOpportunity: repository.update,
    deleteOpportunity: repository.delete,
    restoreOpportunity: repository.restore,
    saveIntakeReviewDraft: repository.saveIntakeReviewDraft,
    completeIntakeReview: repository.completeIntakeReview,
    stageTenderUpload: repository.stageTenderUpload,
    saveComplianceRequirementReview:
      repository.saveComplianceRequirementReview,
    completeComplianceReview: repository.completeComplianceReview,
    saveAssessmentItems: repository.saveAssessmentItems,
    saveAssessmentDecision: repository.saveAssessmentDecision,
    upsertAssessmentTask: repository.upsertAssessmentTask,
    deleteAssessmentTask: repository.deleteAssessmentTask,
    saveSubmissionApproval: repository.saveSubmissionApproval,
    saveSubmissionChecklistItem: repository.saveSubmissionChecklistItem,
    markOpportunityReadyForSubmission: repository.markReadyForSubmission,
    recordOpportunitySubmission: repository.recordSubmission,
  }
}

export function useSuppliers() {
  const repository = dataRepository.suppliers
  const state = useSyncExternalStore(
    repository.subscribe,
    repository.getSnapshot,
    repository.getServerSnapshot
  )
  const isHydrated = useSyncExternalStore(
    repository.subscribe,
    repository.getIsHydrated,
    repository.getIsHydratedServer
  )

  useEffect(() => {
    void repository.initialize()
  }, [repository])

  return {
    state,
    isHydrated,
    createSupplier: repository.create,
    updateSupplier: repository.update,
    deactivateSupplier: repository.deactivate,
    listSuppliersForOpportunity: repository.listForOpportunity,
    linkSupplierToOpportunity: repository.linkToOpportunity,
    unlinkSupplierFromOpportunity: repository.unlinkFromOpportunity,
  }
}

export function useContracts() {
  const repository = dataRepository.contracts
  const state = useSyncExternalStore(
    repository.subscribe,
    repository.getSnapshot,
    repository.getServerSnapshot
  )
  const isHydrated = useSyncExternalStore(
    repository.subscribe,
    repository.getIsHydrated,
    repository.getIsHydratedServer
  )

  useEffect(() => {
    void repository.initialize()
  }, [repository])

  return {
    state,
    isHydrated,
    createContract: repository.create,
    updateContract: repository.update,
  }
}

export function useComplianceDocuments() {
  const repository = dataRepository.complianceDocuments
  const state = useSyncExternalStore(
    repository.subscribe,
    repository.getSnapshot,
    repository.getServerSnapshot
  )
  const isHydrated = useSyncExternalStore(
    repository.subscribe,
    repository.getIsHydrated,
    repository.getIsHydratedServer
  )
  const storageError = useSyncExternalStore(
    repository.subscribe,
    repository.getStorageError,
    repository.getStorageErrorServer
  )

  useEffect(() => {
    void repository.initialize()
  }, [repository])

  async function saveComplianceDocument(
    input: ComplianceDocumentInput
  ): Promise<ComplianceDocumentSaveResult> {
    if (input.documentId) {
      const document = await repository.update(input.documentId, input)

      return { document, action: "updated" }
    }

    const document = await repository.create(input)

    return { document, action: "created" }
  }

  async function deleteComplianceDocument(documentId: string) {
    await repository.delete(documentId)
  }

  return {
    state,
    isHydrated,
    storageError,
    listDocuments: repository.list,
    getDocument: repository.get,
    saveComplianceDocument,
    deleteComplianceDocument,
  }
}
