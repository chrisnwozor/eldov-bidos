/**
 * The signed-in user that the server layout passes to the application shell.
 * Only display values are included. No token or account identifier is exposed
 * to client components.
 */
export type SignedInUser = {
  name: string | null
  email: string
  image: string | null
}

/** Use the Google display name when it exists, otherwise the email. */
export function getUserDisplayName(user: SignedInUser): string {
  const name = user.name?.trim()

  return name && name.length > 0 ? name : user.email
}

/** Two-letter avatar fallback built from the name or the email. */
export function getUserInitials(user: SignedInUser): string {
  const source = user.name?.trim() || user.email
  const parts = source.split(/\s+/).filter(Boolean)

  if (parts.length === 0) {
    return "?"
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }

  return `${parts[0].slice(0, 1)}${parts[parts.length - 1].slice(0, 1)}`.toUpperCase()
}
