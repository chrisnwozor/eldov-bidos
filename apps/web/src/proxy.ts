import { NextResponse } from "next/server"

import { auth } from "@/auth"
import { getAdminEmails, isAdminEmail } from "@/lib/auth/admin"
import { getAllowedEmails, isEmailAllowed } from "@/lib/auth/allow-list"
import { decideRequest } from "@/lib/auth/request-policy"

/**
 * Next.js 16 request interception (formerly middleware).
 *
 * The session is checked here for every page and API request. `auth` keeps the
 * JWT session alive. The email allow-list is checked again so a session created
 * before an address was removed from ALLOWED_EMAILS loses access immediately.
 *
 * Administrator-only paths also check ADMIN_EMAILS. A signed-in non-admin gets
 * a redirect for pages and 403 JSON for API routes.
 */
export default auth((request) => {
  const hasSession = Boolean(request.auth?.user)
  const email = request.auth?.user?.email ?? null
  const isAuthenticated = isEmailAllowed(email, getAllowedEmails())
  const isAdmin = isAuthenticated && isAdminEmail(email, getAdminEmails())
  const access = decideRequest({
    pathname: request.nextUrl.pathname,
    isAuthenticated,
    isAdmin,
  })

  if (access === "allow") {
    return NextResponse.next()
  }

  if (access === "unauthorized-api") {
    return NextResponse.json(
      { error: "Authentication required." },
      {
        status: 401,
        headers: {
          "cache-control": "no-store",
        },
      }
    )
  }

  if (access === "forbidden-api") {
    return NextResponse.json(
      { error: "Administrator access required." },
      {
        status: 403,
        headers: {
          "cache-control": "no-store",
        },
      }
    )
  }

  if (access === "redirect-to-access-denied") {
    const deniedUrl = request.nextUrl.clone()

    deniedUrl.pathname = "/access-denied"
    deniedUrl.search = ""

    return NextResponse.redirect(deniedUrl)
  }

  // A session can exist after its address was removed from ALLOWED_EMAILS.
  // Send that user to the access-denied page instead of a sign-in loop.
  if (hasSession) {
    const deniedUrl = request.nextUrl.clone()

    deniedUrl.pathname = "/access-denied"
    deniedUrl.search = ""

    return NextResponse.redirect(deniedUrl)
  }

  const callbackUrl = `${request.nextUrl.pathname}${request.nextUrl.search}`
  const signInUrl = request.nextUrl.clone()

  signInUrl.pathname = "/sign-in"
  signInUrl.search = ""
  signInUrl.searchParams.set("callbackUrl", callbackUrl)

  return NextResponse.redirect(signInUrl)
})

export const config = {
  // Skip Next.js internals, the bundled demo document and static assets.
  // `/api/auth/*`, `/api/health`, `/sign-in` and `/access-denied` are allowed
  // by the policy in `lib/auth/request-policy.ts`.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|demo-documents/|.*\\.(?:svg|png|jpe?g|gif|webp|ico|css|js|mjs|map|txt|woff2?|ttf|otf)$).*)",
  ],
}
