import type { z } from "zod"

import {
  complianceDocumentListResponseSchema,
  complianceDocumentResponseSchema,
  opportunityListResponseSchema,
  opportunityResponseSchema,
  type OpportunityRecord,
} from "@/lib/api/schemas"
import type {
  ComplianceDocumentRecord,
} from "@/lib/data/domain"
import type {
  ComplianceDocumentRepository,
  OpportunityRepository,
  OpportunityWorkflowState,
} from "@/lib/data/repository"
import { appConfig } from "@/lib/env"
import {
  applyAssessmentDecision,
  applyAssessmentItems,
  applyAssessmentTaskDelete,
  applyAssessmentTaskUpsert,
  applyComplianceRequirementReview,
  applyComplianceReviewComplete,
  applyIntakeReviewComplete,
  applyIntakeReviewDraft,
  applySubmissionApproval,
  applySubmissionChecklistItem,
  applySubmissionReady,
  applySubmissionRecorded,
  applyTenderUpload,
  type WorkflowUpdate,
} from "@/lib/opportunity-workflow-reducer"

/**
 * HTTP implementation of the data repository.
 *
 * Snapshots stay in memory for React. Every write calls the App Router API
 * routes and then updates the cached snapshot. The active implementation is
 * selected in `active-repository.ts` with `NEXT_PUBLIC_DATA_SOURCE=api`.
 */

const HTTP_ERROR_MESSAGE = "The API request failed."
const COMPLIANCE_LOAD_ERROR =
  "Could not load compliance documents from the API. Check the API and database."

function createEmptyWorkflowState(): OpportunityWorkflowState {
  return {
    version: 1,
    opportunities: [],
    archivedOpportunities: [],
    intakeReviews: [],
    complianceReviews: [],
    assessments: [],
    submissions: [],
  }
}

function createEmptyComplianceState() {
  return {
    version: 1 as const,
    documents: [] as ComplianceDocumentRecord[],
  }
}

/** Stable snapshots: React requires the server snapshot to keep its identity. */
const EMPTY_WORKFLOW_STATE = createEmptyWorkflowState()
const EMPTY_COMPLIANCE_STATE = createEmptyComplianceState()

class ApiRequestError extends Error {
  status: number

  constructor(status: number) {
    super(HTTP_ERROR_MESSAGE)
    this.name = "ApiRequestError"
    this.status = status
  }
}

function apiUrl(path: string): string {
  const baseUrl = appConfig.apiBaseUrl
    ? appConfig.apiBaseUrl.replace(/\/+$/, "")
    : ""

  return `${baseUrl}${path}`
}

async function fetchApi(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(apiUrl(path), {
    ...init,
    cache: "no-store",
    headers: {
      "content-type": "application/json",
    },
  })

  if (!response.ok) {
    throw new ApiRequestError(response.status)
  }

  if (response.status === 204) {
    return null
  }

  return response.json()
}

async function requestJson<TSchema extends z.ZodType>(
  path: string,
  schema: TSchema,
  init?: RequestInit
): Promise<z.infer<TSchema>> {
  const body = await fetchApi(path, init)

  return schema.parse(body)
}

function stateWithRecord(
  state: OpportunityWorkflowState,
  record: OpportunityRecord
): OpportunityWorkflowState {
  const opportunityId = record.opportunity.id

  return {
    version: 1,
    opportunities: [
      record.opportunity,
      ...state.opportunities.filter(
        (opportunity) => opportunity.id !== opportunityId
      ),
    ],
    archivedOpportunities: state.archivedOpportunities,
    intakeReviews: record.intakeReview
      ? [
          record.intakeReview,
          ...state.intakeReviews.filter(
            (review) => review.opportunityId !== opportunityId
          ),
        ]
      : state.intakeReviews.filter(
          (review) => review.opportunityId !== opportunityId
        ),
    complianceReviews: record.complianceReview
      ? [
          record.complianceReview,
          ...state.complianceReviews.filter(
            (review) => review.opportunityId !== opportunityId
          ),
        ]
      : state.complianceReviews.filter(
          (review) => review.opportunityId !== opportunityId
        ),
    assessments: record.assessment
      ? [
          record.assessment,
          ...state.assessments.filter(
            (assessment) => assessment.opportunityId !== opportunityId
          ),
        ]
      : state.assessments.filter(
          (assessment) => assessment.opportunityId !== opportunityId
        ),
    submissions: record.submission
      ? [
          record.submission,
          ...state.submissions.filter(
            (submission) => submission.opportunityId !== opportunityId
          ),
        ]
      : state.submissions.filter(
          (submission) => submission.opportunityId !== opportunityId
        ),
  }
}

function stateWithoutOpportunity(
  state: OpportunityWorkflowState,
  opportunityId: string
): OpportunityWorkflowState {
  return {
    version: 1,
    opportunities: state.opportunities.filter(
      (opportunity) => opportunity.id !== opportunityId
    ),
    archivedOpportunities: state.archivedOpportunities,
    intakeReviews: state.intakeReviews.filter(
      (review) => review.opportunityId !== opportunityId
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
  }
}

function stateFromRecords(
  records: readonly OpportunityRecord[]
): OpportunityWorkflowState {
  return {
    version: 1,
    opportunities: records.map((record) => ({ ...record.opportunity })),
    archivedOpportunities: [],
    intakeReviews: records.flatMap((record) =>
      record.intakeReview ? [record.intakeReview] : []
    ),
    complianceReviews: records.flatMap((record) =>
      record.complianceReview ? [record.complianceReview] : []
    ),
    assessments: records.flatMap((record) =>
      record.assessment ? [record.assessment] : []
    ),
    submissions: records.flatMap((record) =>
      record.submission ? [record.submission] : []
    ),
  }
}

function recordForOpportunity(
  state: OpportunityWorkflowState,
  opportunityId: string
): OpportunityRecord | null {
  const opportunity = state.opportunities.find(
    (item) => item.id === opportunityId
  )

  if (!opportunity) {
    return null
  }

  return {
    opportunity,
    intakeReview:
      state.intakeReviews.find(
        (review) => review.opportunityId === opportunityId
      ) ?? null,
    complianceReview:
      state.complianceReviews.find(
        (review) => review.opportunityId === opportunityId
      ) ?? null,
    assessment:
      state.assessments.find(
        (assessment) => assessment.opportunityId === opportunityId
      ) ?? null,
    submission:
      state.submissions.find(
        (submission) => submission.opportunityId === opportunityId
      ) ?? null,
  }
}

async function fetchOpportunityRecord(
  opportunityId: string
): Promise<OpportunityRecord | null> {
  try {
    const response = await requestJson(
      `/api/opportunities/${encodeURIComponent(opportunityId)}`,
      opportunityResponseSchema
    )

    return response.opportunity
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      return null
    }

    throw error
  }
}

async function saveOpportunityRecord(
  record: OpportunityRecord
): Promise<OpportunityRecord> {
  const path = `/api/opportunities/${encodeURIComponent(record.opportunity.id)}`
  const body = JSON.stringify(record)

  try {
    const response = await requestJson(path, opportunityResponseSchema, {
      method: "PUT",
      body,
    })

    return response.opportunity
  } catch (error) {
    if (!(error instanceof ApiRequestError) || error.status !== 404) {
      throw error
    }

    const response = await requestJson(
      "/api/opportunities",
      opportunityResponseSchema,
      { method: "POST", body }
    )

    return response.opportunity
  }
}

export function createHttpOpportunityRepository(): OpportunityRepository {
  let state = createEmptyWorkflowState()
  let hydrated = false
  let initialization: Promise<void> | null = null
  const listeners = new Set<() => void>()

  function notify() {
    listeners.forEach((listener) => listener())
  }

  async function initialize() {
    if (hydrated) {
      return
    }

    if (!initialization) {
      initialization = (async () => {
        try {
          const [active, archived] = await Promise.all([
            requestJson("/api/opportunities", opportunityListResponseSchema),
            requestJson(
              "/api/opportunities?status=archived",
              opportunityListResponseSchema
            ),
          ])

          state = {
            ...stateFromRecords(active.opportunities),
            archivedOpportunities: archived.opportunities.map((record) => ({
              ...record.opportunity,
            })),
          }
        } catch {
          // Keep the empty snapshot. The screens show their empty states.
        } finally {
          hydrated = true
          initialization = null
          notify()
        }
      })()
    }

    await initialization
  }

  async function commitRecord(record: OpportunityRecord) {
    state = stateWithRecord(state, record)
    notify()
  }

  async function persistUpdate(
    opportunityId: string,
    update: WorkflowUpdate
  ) {
    if (update.state !== state) {
      const record = recordForOpportunity(update.state, opportunityId)

      if (!record) {
        throw new Error("Opportunity is not loaded from the API.")
      }

      const saved = await saveOpportunityRecord(record)

      await commitRecord(saved)
    }

    return update.result
  }

  return {
    async initialize() {
      await initialize()
    },
    subscribe(listener) {
      listeners.add(listener)

      return () => {
        listeners.delete(listener)
      }
    },
    getSnapshot() {
      return state
    },
    getServerSnapshot() {
      return EMPTY_WORKFLOW_STATE
    },
    getIsHydrated() {
      return hydrated
    },
    getIsHydratedServer() {
      return false
    },

    async list() {
      await initialize()

      return state.opportunities.map((opportunity) => ({ ...opportunity }))
    },

    async get(id) {
      await initialize()
      const opportunity = state.opportunities.find((item) => item.id === id)

      return opportunity ? { ...opportunity } : null
    },

    async create(opportunity) {
      const response = await requestJson(
        "/api/opportunities",
        opportunityResponseSchema,
        {
          method: "POST",
          body: JSON.stringify({
            opportunity,
            intakeReview: null,
            complianceReview: null,
            assessment: null,
            submission: null,
          }),
        }
      )

      await commitRecord(response.opportunity)

      return { ...response.opportunity.opportunity }
    },

    async update(opportunity) {
      // Fall back to a fresh read so a cold cache cannot erase stored workflow
      // state with nulls.
      const existing =
        recordForOpportunity(state, opportunity.id) ??
        (await fetchOpportunityRecord(opportunity.id))
      const record: OpportunityRecord = existing
        ? { ...existing, opportunity }
        : {
            opportunity,
            intakeReview: null,
            complianceReview: null,
            assessment: null,
            submission: null,
          }
      const saved = await saveOpportunityRecord(record)

      await commitRecord(saved)

      return { ...saved.opportunity }
    },

    async delete(id) {
      const archivedOpportunity = state.opportunities.find(
        (opportunity) => opportunity.id === id
      )

      try {
        await fetchApi(`/api/opportunities/${encodeURIComponent(id)}`, {
          method: "DELETE",
        })
      } catch (error) {
        if (!(error instanceof ApiRequestError) || error.status !== 404) {
          throw error
        }
      }

      state = {
        ...stateWithoutOpportunity(state, id),
        archivedOpportunities: archivedOpportunity
          ? [
              archivedOpportunity,
              ...state.archivedOpportunities.filter(
                (opportunity) => opportunity.id !== id
              ),
            ]
          : state.archivedOpportunities,
      }
      notify()
    },

    async listArchived() {
      await initialize()

      return state.archivedOpportunities.map((opportunity) => ({
        ...opportunity,
      }))
    },

    async restore(id) {
      const response = await requestJson(
        `/api/opportunities/${encodeURIComponent(id)}/restore`,
        opportunityResponseSchema,
        { method: "POST" }
      )
      const record = response.opportunity

      state = {
        ...stateWithRecord(state, record),
        archivedOpportunities: state.archivedOpportunities.filter(
          (opportunity) => opportunity.id !== id
        ),
      }
      notify()

      return { ...record.opportunity }
    },

    async saveIntakeReviewDraft(opportunityId, values, completionPercentage) {
      return persistUpdate(
        opportunityId,
        applyIntakeReviewDraft(
          state,
          opportunityId,
          values,
          completionPercentage
        )
      )
    },

    async completeIntakeReview(opportunityId, values) {
      return persistUpdate(
        opportunityId,
        applyIntakeReviewComplete(state, opportunityId, values)
      )
    },

    async stageTenderUpload(input) {
      const update = applyTenderUpload(state, input)
      const saved = await saveOpportunityRecord(update.record)

      state = stateWithRecord(update.state, saved)
      notify()
    },

    async saveComplianceRequirementReview(opportunityId, update) {
      return persistUpdate(
        opportunityId,
        applyComplianceRequirementReview(state, opportunityId, update)
      )
    },

    async completeComplianceReview(opportunityId) {
      return persistUpdate(
        opportunityId,
        applyComplianceReviewComplete(state, opportunityId)
      )
    },

    async saveAssessmentItems(opportunityId, items) {
      return persistUpdate(
        opportunityId,
        applyAssessmentItems(state, opportunityId, items)
      )
    },

    async saveAssessmentDecision(opportunityId, decision) {
      return persistUpdate(
        opportunityId,
        applyAssessmentDecision(state, opportunityId, decision)
      )
    },

    async upsertAssessmentTask(opportunityId, task) {
      return persistUpdate(
        opportunityId,
        applyAssessmentTaskUpsert(state, opportunityId, task)
      )
    },

    async deleteAssessmentTask(opportunityId, taskId) {
      return persistUpdate(
        opportunityId,
        applyAssessmentTaskDelete(state, opportunityId, taskId)
      )
    },

    async saveSubmissionApproval(opportunityId, update) {
      return persistUpdate(
        opportunityId,
        applySubmissionApproval(state, opportunityId, update)
      )
    },

    async saveSubmissionChecklistItem(opportunityId, update) {
      return persistUpdate(
        opportunityId,
        applySubmissionChecklistItem(state, opportunityId, update)
      )
    },

    async markReadyForSubmission(opportunityId) {
      return persistUpdate(
        opportunityId,
        applySubmissionReady(state, opportunityId)
      )
    },

    async recordSubmission(opportunityId, input) {
      return persistUpdate(
        opportunityId,
        applySubmissionRecorded(state, opportunityId, input)
      )
    },
  }
}

export function createHttpComplianceDocumentRepository(): ComplianceDocumentRepository {
  let state = createEmptyComplianceState()
  let hydrated = false
  let storageError: string | null = null
  let initialization: Promise<void> | null = null
  const listeners = new Set<() => void>()

  function notify() {
    listeners.forEach((listener) => listener())
  }

  async function initialize() {
    if (hydrated) {
      return
    }

    if (!initialization) {
      initialization = (async () => {
        try {
          const response = await requestJson(
            "/api/compliance-documents",
            complianceDocumentListResponseSchema
          )

          state = { version: 1, documents: response.documents }
          storageError = null
        } catch {
          storageError = COMPLIANCE_LOAD_ERROR
        } finally {
          hydrated = true
          initialization = null
          notify()
        }
      })()
    }

    await initialization
  }

  async function commitDocument(document: ComplianceDocumentRecord) {
    state = {
      version: 1,
      documents: [
        document,
        ...state.documents.filter((item) => item.id !== document.id),
      ],
    }
    notify()
  }

  return {
    async initialize() {
      await initialize()
    },
    subscribe(listener) {
      listeners.add(listener)

      return () => {
        listeners.delete(listener)
      }
    },
    getSnapshot() {
      return state
    },
    getServerSnapshot() {
      return EMPTY_COMPLIANCE_STATE
    },
    getIsHydrated() {
      return hydrated
    },
    getIsHydratedServer() {
      return false
    },
    getStorageError() {
      return storageError
    },
    getStorageErrorServer() {
      return null
    },

    async list() {
      await initialize()

      return state.documents.map((document) => ({ ...document }))
    },

    async get(id) {
      await initialize()
      const document = state.documents.find((item) => item.id === id)

      return document ? { ...document } : null
    },

    async create(input) {
      const response = await requestJson(
        "/api/compliance-documents",
        complianceDocumentResponseSchema,
        { method: "POST", body: JSON.stringify(input) }
      )

      await commitDocument(response.document)

      return { ...response.document }
    },

    async update(id, input) {
      const response = await requestJson(
        `/api/compliance-documents/${encodeURIComponent(id)}`,
        complianceDocumentResponseSchema,
        { method: "PUT", body: JSON.stringify(input) }
      )

      await commitDocument(response.document)

      return { ...response.document }
    },

    async delete(id) {
      await fetchApi(`/api/compliance-documents/${encodeURIComponent(id)}`, {
        method: "DELETE",
      })

      const response = await requestJson(
        "/api/compliance-documents",
        complianceDocumentListResponseSchema
      )

      state = { version: 1, documents: response.documents }
      notify()
    },
  }
}
