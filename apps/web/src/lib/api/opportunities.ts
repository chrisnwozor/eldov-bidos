import type { Database } from "@/lib/db/client"
import {
  opportunityRecordSchema,
  resourceIdSchema,
  type OpportunityRecord,
  type OpportunityStatus,
} from "@/lib/api/schemas"
import {
  errorResponse,
  conflictResponse,
  internalErrorResponse,
  jsonResponse,
  noContentResponse,
  notFoundResponse,
  readJson,
  validationErrorResponse,
} from "@/lib/api/responses"
import { getOpportunityUpdateViolation } from "@/lib/opportunity-update-guard"
import type { ApiActor } from "@/lib/auth/actor"
import { SYSTEM_ACTOR } from "@/lib/auth/actor"
import { pickEntityLabel } from "@/lib/audit-log"
import { recordAuditEvent } from "@/lib/db/audit"
import {
  archiveOpportunityRecord,
  createOpportunityRecord,
  getOpportunityRecord,
  listOpportunityRecords,
  replaceOpportunityRecord,
  restoreOpportunityRecord,
} from "@/lib/db/repository"

/**
 * Request handlers for the opportunity API. Route files are thin wrappers, so
 * the tests can call these functions with an in-process Postgres handle.
 */

export async function listOpportunitiesResponse(
  db: Database,
  status: OpportunityStatus = "active"
): Promise<Response> {
  try {
    const records = await listOpportunityRecords(db, status)

    return jsonResponse({ opportunities: records })
  } catch {
    return internalErrorResponse()
  }
}

export async function createOpportunityResponse(
  db: Database,
  request: Request,
  actor: ApiActor = SYSTEM_ACTOR
): Promise<Response> {
  const parsedJson = await readJson(request)

  if (!parsedJson.ok) {
    return parsedJson.response
  }

  const parsed = opportunityRecordSchema.safeParse(parsedJson.value)

  if (!parsed.success) {
    return validationErrorResponse(parsed.error)
  }

  if (!workflowBelongsToOpportunity(parsed.data)) {
    return errorResponse(
      400,
      "Validation failed.",
      [
        {
          path: "opportunity.id",
          message: "Every workflow record must use the opportunity id.",
        },
      ]
    )
  }

  try {
    const created = await createOpportunityRecord(db, parsed.data)

    if (!created) {
      return errorResponse(409, "An opportunity with this id already exists.")
    }

    await recordAuditEvent(db, {
      actorEmail: actor.email,
      action: "create",
      entityType: "opportunity",
      entityId: created.opportunity.id,
      entityLabel: pickEntityLabel(
        created.opportunity.title,
        created.opportunity.reference
      ),
      summary: `Created opportunity ${created.opportunity.reference}.`,
    })

    return jsonResponse({ opportunity: created }, 201)
  } catch {
    return internalErrorResponse()
  }
}

export async function getOpportunityResponse(
  db: Database,
  id: string
): Promise<Response> {
  const parsedId = resourceIdSchema.safeParse(id)

  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error)
  }

  try {
    const record = await getOpportunityRecord(db, id)

    if (!record) {
      return notFoundResponse("Opportunity not found.")
    }

    return jsonResponse({ opportunity: record })
  } catch {
    return internalErrorResponse()
  }
}

export async function updateOpportunityResponse(
  db: Database,
  id: string,
  request: Request,
  actor: ApiActor = SYSTEM_ACTOR
): Promise<Response> {
  const parsedId = resourceIdSchema.safeParse(id)

  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error)
  }

  const parsedJson = await readJson(request)

  if (!parsedJson.ok) {
    return parsedJson.response
  }

  const parsed = opportunityRecordSchema.safeParse(parsedJson.value)

  if (!parsed.success) {
    return validationErrorResponse(parsed.error)
  }

  if (parsed.data.opportunity.id !== id) {
    return errorResponse(400, "Validation failed.", [
      {
        path: "opportunity.id",
        message: "The body id must match the URL id.",
      },
    ])
  }

  if (!workflowBelongsToOpportunity(parsed.data)) {
    return errorResponse(400, "Validation failed.", [
      {
        path: "opportunity.id",
        message: "Every workflow record must use the opportunity id.",
      },
    ])
  }

  try {
    const current = await getOpportunityRecord(db, id)

    if (!current) {
      return notFoundResponse("Opportunity not found.")
    }

    const violation = getOpportunityUpdateViolation(current, parsed.data)

    if (violation) {
      return conflictResponse(violation.message)
    }

    const updated = await replaceOpportunityRecord(db, parsed.data)

    if (!updated) {
      return notFoundResponse("Opportunity not found.")
    }

    const stageChanged = current.opportunity.stage !== updated.opportunity.stage

    await recordAuditEvent(db, {
      actorEmail: actor.email,
      action: stageChanged ? "status-change" : "update",
      entityType: "opportunity",
      entityId: updated.opportunity.id,
      entityLabel: pickEntityLabel(
        updated.opportunity.title,
        updated.opportunity.reference
      ),
      summary: stageChanged
        ? `Stage changed from ${current.opportunity.stage} to ${updated.opportunity.stage}.`
        : `Updated opportunity ${updated.opportunity.reference}.`,
    })

    return jsonResponse({ opportunity: updated })
  } catch {
    return internalErrorResponse()
  }
}

export async function deleteOpportunityResponse(
  db: Database,
  id: string,
  actor: ApiActor = SYSTEM_ACTOR
): Promise<Response> {
  const parsedId = resourceIdSchema.safeParse(id)

  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error)
  }

  try {
    const existing = await getOpportunityRecord(db, id)
    const archived = await archiveOpportunityRecord(db, id)

    if (!archived) {
      return notFoundResponse("Opportunity not found.")
    }

    await recordAuditEvent(db, {
      actorEmail: actor.email,
      action: "archive",
      entityType: "opportunity",
      entityId: id,
      entityLabel: pickEntityLabel(
        existing?.opportunity.title,
        existing?.opportunity.reference
      ),
      summary: existing
        ? `Archived opportunity ${existing.opportunity.reference}.`
        : "Archived opportunity.",
    })

    return noContentResponse()
  } catch {
    return internalErrorResponse()
  }
}

export async function restoreOpportunityResponse(
  db: Database,
  id: string,
  actor: ApiActor = SYSTEM_ACTOR
): Promise<Response> {
  const parsedId = resourceIdSchema.safeParse(id)

  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error)
  }

  try {
    const restored = await restoreOpportunityRecord(db, id)

    if (!restored) {
      return notFoundResponse("Archived opportunity not found.")
    }

    await recordAuditEvent(db, {
      actorEmail: actor.email,
      action: "restore",
      entityType: "opportunity",
      entityId: restored.opportunity.id,
      entityLabel: pickEntityLabel(
        restored.opportunity.title,
        restored.opportunity.reference
      ),
      summary: `Restored opportunity ${restored.opportunity.reference}.`,
    })

    return jsonResponse({ opportunity: restored })
  } catch {
    return internalErrorResponse()
  }
}

function workflowBelongsToOpportunity(record: OpportunityRecord): boolean {
  const id = record.opportunity.id
  const workflowRecords = [
    record.intakeReview,
    record.complianceReview,
    record.assessment,
    record.submission,
  ]

  return workflowRecords.every(
    (workflowRecord) =>
      workflowRecord === null || workflowRecord.opportunityId === id
  )
}
