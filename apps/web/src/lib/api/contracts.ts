import type { Database } from "@/lib/db/client"
import type { ContractRecord } from "@/lib/contracts"
import {
  contractRecordSchema,
  resourceIdSchema,
} from "@/lib/api/schemas"
import {
  errorResponse,
  internalErrorResponse,
  jsonResponse,
  notFoundResponse,
  readJson,
  validationErrorResponse,
} from "@/lib/api/responses"
import type { ApiActor } from "@/lib/auth/actor"
import { SYSTEM_ACTOR } from "@/lib/auth/actor"
import { pickEntityLabel } from "@/lib/audit-log"
import { recordAuditEvent } from "@/lib/db/audit"
import {
  createContractRecord,
  getContractRecord,
  listContractRecords,
  replaceContractRecord,
} from "@/lib/db/repository"

/**
 * Request handlers for the contract API. A contract is written with its
 * milestones in one request, so one contract edit stays atomic.
 */

/**
 * Record the milestone changes that a contract replace implies. New and
 * removed milestones and status changes each get one short event; unchanged
 * milestones stay quiet.
 */
async function recordMilestoneAuditEvents(
  db: Database,
  previous: ContractRecord | null,
  updated: ContractRecord,
  actor: ApiActor
): Promise<void> {
  const previousById = new Map(
    (previous?.milestones ?? []).map((milestone) => [milestone.id, milestone])
  )
  const nextIds = new Set(updated.milestones.map((milestone) => milestone.id))

  for (const milestone of updated.milestones) {
    const before = previousById.get(milestone.id)

    if (!before) {
      await recordAuditEvent(db, {
        actorEmail: actor.email,
        action: "create",
        entityType: "milestone",
        entityId: milestone.id,
        entityLabel: pickEntityLabel(milestone.description),
        summary: `Added milestone ${milestone.description} to contract ${updated.contract.contractNumber}.`,
      })
      continue
    }

    if (before.status !== milestone.status) {
      await recordAuditEvent(db, {
        actorEmail: actor.email,
        action: "status-change",
        entityType: "milestone",
        entityId: milestone.id,
        entityLabel: pickEntityLabel(milestone.description),
        summary: `Milestone status changed from ${before.status} to ${milestone.status}.`,
      })
    }
  }

  for (const milestone of previous?.milestones ?? []) {
    if (!nextIds.has(milestone.id)) {
      await recordAuditEvent(db, {
        actorEmail: actor.email,
        action: "delete",
        entityType: "milestone",
        entityId: milestone.id,
        entityLabel: pickEntityLabel(milestone.description),
        summary: `Removed milestone ${milestone.description} from contract ${updated.contract.contractNumber}.`,
      })
    }
  }
}

export async function listContractsResponse(db: Database): Promise<Response> {
  try {
    return jsonResponse({ contracts: await listContractRecords(db) })
  } catch {
    return internalErrorResponse()
  }
}

export async function createContractResponse(
  db: Database,
  request: Request,
  actor: ApiActor = SYSTEM_ACTOR
): Promise<Response> {
  const parsedJson = await readJson(request)

  if (!parsedJson.ok) {
    return parsedJson.response
  }

  const parsed = contractRecordSchema.safeParse(parsedJson.value)

  if (!parsed.success) {
    return validationErrorResponse(parsed.error)
  }

  try {
    const created = await createContractRecord(db, parsed.data)

    if (!created) {
      return errorResponse(409, "A contract with this id already exists.")
    }

    await recordAuditEvent(db, {
      actorEmail: actor.email,
      action: "create",
      entityType: "contract",
      entityId: created.contract.id,
      entityLabel: pickEntityLabel(
        created.contract.title,
        created.contract.contractNumber
      ),
      summary: `Created contract ${created.contract.contractNumber}.`,
    })

    return jsonResponse({ contract: created }, 201)
  } catch {
    return internalErrorResponse()
  }
}

export async function getContractResponse(
  db: Database,
  id: string
): Promise<Response> {
  const parsedId = resourceIdSchema.safeParse(id)

  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error)
  }

  try {
    const record = await getContractRecord(db, id)

    if (!record) {
      return notFoundResponse("Contract not found.")
    }

    return jsonResponse({ contract: record })
  } catch {
    return internalErrorResponse()
  }
}

export async function updateContractResponse(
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

  const parsed = contractRecordSchema.safeParse(parsedJson.value)

  if (!parsed.success) {
    return validationErrorResponse(parsed.error)
  }

  if (parsed.data.contract.id !== id) {
    return errorResponse(400, "Validation failed.", [
      {
        path: "contract.id",
        message: "The body id must match the URL id.",
      },
    ])
  }

  try {
    const previous = await getContractRecord(db, id)
    const updated = await replaceContractRecord(db, parsed.data)

    if (!updated) {
      return notFoundResponse("Contract not found.")
    }

    const statusChanged = previous?.contract.status !== updated.contract.status

    await recordAuditEvent(db, {
      actorEmail: actor.email,
      action: statusChanged ? "status-change" : "update",
      entityType: "contract",
      entityId: updated.contract.id,
      entityLabel: pickEntityLabel(
        updated.contract.title,
        updated.contract.contractNumber
      ),
      summary: statusChanged
        ? `Contract status changed from ${previous?.contract.status ?? "unknown"} to ${updated.contract.status}.`
        : `Updated contract ${updated.contract.contractNumber}.`,
    })

    await recordMilestoneAuditEvents(db, previous, updated, actor)

    return jsonResponse({ contract: updated })
  } catch {
    return internalErrorResponse()
  }
}
