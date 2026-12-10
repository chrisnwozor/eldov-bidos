/**
 * Email allow-list rules.
 *
 * `ALLOWED_EMAILS` is a comma-separated list of approved Google account
 * addresses. Matching is case-insensitive and ignores surrounding whitespace.
 * The list is the only authorization rule in the app: there are no roles yet.
 *
 * Fail closed: a missing, empty or malformed list denies every account.
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Split, trim, lower-case and de-duplicate the raw environment value. */
export function parseAllowedEmails(
  value: string | null | undefined
): readonly string[] {
  if (!value) {
    return []
  }

  const allowedEmails = new Set<string>()

  for (const entry of value.split(",")) {
    const email = entry.trim().toLowerCase()

    if (email.length > 0 && EMAIL_PATTERN.test(email)) {
      allowedEmails.add(email)
    }
  }

  return [...allowedEmails]
}

/** Read the allow-list from the server-only environment. Never sent to the browser. */
export function getAllowedEmails(
  source: NodeJS.ProcessEnv = process.env
): readonly string[] {
  return parseAllowedEmails(source.ALLOWED_EMAILS)
}

export function normalizeEmail(
  email: string | null | undefined
): string | null {
  if (typeof email !== "string") {
    return null
  }

  const normalized = email.trim().toLowerCase()

  return normalized.length > 0 ? normalized : null
}

/**
 * Check one email address against the allow-list.
 *
 * An empty list always returns false. Callers must treat false as "denied",
 * including when the Google profile has no email address.
 */
export function isEmailAllowed(
  email: string | null | undefined,
  allowedEmails: readonly string[]
): boolean {
  const normalized = normalizeEmail(email)

  if (!normalized || allowedEmails.length === 0) {
    return false
  }

  return allowedEmails.includes(normalized)
}

/**
 * The complete sign-in rule used by the Auth.js `signIn` callback.
 *
 * Fail closed on the provider, on Google's verified-email claim and on the
 * allow-list. Any missing value denies the sign-in.
 */
export function isGoogleSignInAllowed(input: {
  provider: string | null | undefined
  emailVerified: boolean | null | undefined
  email: string | null | undefined
  allowedEmails: readonly string[]
}): boolean {
  if (input.provider !== "google") {
    return false
  }

  if (input.emailVerified !== true) {
    return false
  }

  return isEmailAllowed(input.email, input.allowedEmails)
}
