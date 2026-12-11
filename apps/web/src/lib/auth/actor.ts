/**
 * The identity that a write API records on an audit event.
 *
 * Pure module: it has no Next.js or Auth.js import, so request handlers can
 * import the type without loading the auth stack in tests.
 */
export type ApiActor = {
  email: string
}

/**
 * Fallback actor for direct handler calls that do not come from an HTTP
 * request, such as unit tests. Route handlers always pass the signed-in user.
 */
export const SYSTEM_ACTOR: ApiActor = { email: "system" }
