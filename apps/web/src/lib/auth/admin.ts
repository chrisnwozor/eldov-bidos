import { isEmailAllowed, parseAllowedEmails } from "@/lib/auth/allow-list"

/**
 * Administrator access rules.
 *
 * `ADMIN_EMAILS` is a comma-separated, case-insensitive list of administrator
 * addresses. It is a server-only variable and is never sent to the browser.
 *
 * Fail closed: a missing, empty or malformed list means nobody is an
 * administrator. The rest of the app keeps working for every allowed user.
 *
 * An administrator must also be on `ALLOWED_EMAILS`. The sign-in and proxy
 * allow-list checks always run before the administrator check.
 */

/** Read the administrator list from the server-only environment. */
export function getAdminEmails(
  source: NodeJS.ProcessEnv = process.env
): readonly string[] {
  return parseAllowedEmails(source.ADMIN_EMAILS)
}

/**
 * Check one email address against the administrator list. An empty list always
 * returns false.
 */
export function isAdminEmail(
  email: string | null | undefined,
  adminEmails: readonly string[]
): boolean {
  return isEmailAllowed(email, adminEmails)
}
