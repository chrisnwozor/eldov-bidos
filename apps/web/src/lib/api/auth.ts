import { auth } from "@/auth"
import { errorResponse } from "@/lib/api/responses"
import type { ApiActor } from "@/lib/auth/actor"
import { getAllowedEmails, isEmailAllowed, normalizeEmail } from "@/lib/auth/allow-list"

/**
 * Defense in depth for API route handlers.
 *
 * `proxy.ts` already rejects unauthenticated API requests with 401, but every
 * route calls this guard too. The allow-list is checked again so a JWT session
 * issued before an address was removed from ALLOWED_EMAILS stops working.
 *
 * Returns null when the request may continue, or a ready-to-return 401.
 */
export async function requireApiSession(): Promise<Response | null> {
  const session = await auth()
  const isAllowed = isEmailAllowed(
    session?.user?.email ?? null,
    getAllowedEmails()
  )

  if (!isAllowed) {
    return errorResponse(401, "Authentication required.")
  }

  return null
}

/**
 * Resolve the signed-in actor for a write route.
 *
 * Returns the normalized email in a session object, or a ready-to-return 401.
 * The email is only used for the audit trail; it is never sent to the browser
 * or written to logs.
 */
export async function requireApiActor(): Promise<ApiActor | Response> {
  const session = await auth()
  const email = normalizeEmail(session?.user?.email)

  if (!email || !isEmailAllowed(email, getAllowedEmails())) {
    return errorResponse(401, "Authentication required.")
  }

  return { email }
}
