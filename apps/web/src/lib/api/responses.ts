import type { z } from "zod"

import type { ApiErrorResponse } from "@/lib/api/schemas"

/**
 * API response helpers.
 *
 * Responses never include database errors, connection strings or stack
 * traces. Only a stable, generic message is returned.
 */

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  })
}

export function noContentResponse(): Response {
  return new Response(null, { status: 204 })
}

export function errorResponse(
  status: number,
  message: string,
  issues?: ApiErrorResponse["issues"]
): Response {
  return jsonResponse(issues ? { error: message, issues } : { error: message }, status)
}

export function validationErrorResponse(error: z.ZodError): Response {
  return errorResponse(
    400,
    "Validation failed.",
    error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }))
  )
}

export function notFoundResponse(message = "Not found."): Response {
  return errorResponse(404, message)
}

export function conflictResponse(message: string): Response {
  return errorResponse(409, message)
}

export function internalErrorResponse(): Response {
  return errorResponse(500, "Internal server error.")
}

export type ParsedJson =
  | { ok: true; value: unknown }
  | { ok: false; response: Response }

export async function readJson(request: Request): Promise<ParsedJson> {
  try {
    return { ok: true, value: await request.json() }
  } catch {
    return {
      ok: false,
      response: errorResponse(400, "Request body must be valid JSON."),
    }
  }
}
