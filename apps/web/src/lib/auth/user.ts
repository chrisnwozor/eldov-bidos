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
