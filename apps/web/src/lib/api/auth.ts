import { auth } from "@/auth"
import { errorResponse } from "@/lib/api/responses"
import { getAllowedEmails, isEmailAllowed } from "@/lib/auth/allow-list"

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
