import { demoOpportunityStore } from "@/lib/demo-opportunity-store"
import type { OpportunityRepository } from "@/lib/data/repository"

/**
 * Demo implementation of the opportunity repository. It keeps the prototype
 * working by delegating reads and writes to the existing localStorage store.
 */
export function createLocalOpportunityRepository(): OpportunityRepository {
  return {
    async initialize() {
      demoOpportunityStore.initialize()
    },
    subscribe: demoOpportunityStore.subscribe,
    getSnapshot: demoOpportunityStore.getSnapshot,
    getServerSnapshot: demoOpportunityStore.getServerSnapshot,
    getIsHydrated: demoOpportunityStore.getIsHydrated,
    getIsHydratedServer: demoOpportunityStore.getIsHydratedServer,

    async list() {
      return demoOpportunityStore
        .getSnapshot()
        .opportunities.map((opportunity) => ({ ...opportunity }))
    },

    async get(id) {
      const opportunity = demoOpportunityStore
        .getSnapshot()
        .opportunities.find((item) => item.id === id)

      return opportunity ? { ...opportunity } : null
    },

    async create(opportunity) {
      demoOpportunityStore.upsertOpportunity({ ...opportunity }, true)

      return { ...opportunity }
    },

    async update(opportunity) {
      demoOpportunityStore.upsertOpportunity({ ...opportunity }, false)

      return { ...opportunity }
    },

    async delete(id) {
      demoOpportunityStore.archiveOpportunity(id)
    },

    async listArchived() {
      return demoOpportunityStore
        .getSnapshot()
        .archivedOpportunities.map((opportunity) => ({ ...opportunity }))
    },

    async restore(id) {
      return demoOpportunityStore.restoreOpportunity(id)
    },

    async saveIntakeReviewDraft(
      opportunityId,
      values,
      completionPercentage
    ) {
      return demoOpportunityStore.saveIntakeReviewDraft(
        opportunityId,
        values,
        completionPercentage
      )
    },

    async completeIntakeReview(opportunityId, values) {
      return demoOpportunityStore.completeIntakeReview(opportunityId, values)
    },

    async stageTenderUpload(input) {
      demoOpportunityStore.stageDemoTenderUpload(input)
    },

    async saveComplianceRequirementReview(opportunityId, update) {
      return demoOpportunityStore.saveComplianceRequirementReview(
        opportunityId,
        update
      )
    },

    async completeComplianceReview(opportunityId) {
      return demoOpportunityStore.completeComplianceReview(opportunityId)
    },

    async saveAssessmentItems(opportunityId, items) {
      return demoOpportunityStore.saveAssessmentItems(opportunityId, items)
    },

    async saveAssessmentDecision(opportunityId, decision) {
      return demoOpportunityStore.saveAssessmentDecision(
        opportunityId,
        decision
      )
    },

    async upsertAssessmentTask(opportunityId, task) {
      return demoOpportunityStore.upsertAssessmentTask(opportunityId, task)
    },

    async deleteAssessmentTask(opportunityId, taskId) {
      return demoOpportunityStore.deleteAssessmentTask(opportunityId, taskId)
    },

    async saveSubmissionApproval(opportunityId, update) {
      return demoOpportunityStore.saveSubmissionApproval(
        opportunityId,
        update
      )
    },

    async saveSubmissionChecklistItem(opportunityId, update) {
      return demoOpportunityStore.saveSubmissionChecklistItem(
        opportunityId,
        update
      )
    },

    async markReadyForSubmission(opportunityId) {
      return demoOpportunityStore.markOpportunityReadyForSubmission(
        opportunityId
      )
    },

    async recordSubmission(opportunityId, input) {
      return demoOpportunityStore.recordOpportunitySubmission(
        opportunityId,
        input
      )
    },
  }
}
