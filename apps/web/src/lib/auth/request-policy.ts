/**
 * Request policy for the Next.js proxy (`src/proxy.ts`).
 *
 * Everything requires a session except:
 * - `/api/health` and `/api/auth/*`
 * - the sign-in and access-denied pages
 * - Next.js internals and static assets
 *
 * Unauthenticated page requests redirect to sign-in. Unauthenticated API
 * requests return 401 JSON. This module is pure so the policy can be tested
 * without a running server.
 */

export type RequestAccess =
  | "allow"
  | "redirect-to-sign-in"
  | "unauthorized-api"

const PUBLIC_PAGE_PATHS = new Set(["/sign-in", "/access-denied"])
const PUBLIC_API_PATHS = new Set(["/api/health"])
const PUBLIC_API_PREFIX = "/api/auth/"
const STATIC_ASSET_PATTERN =
  /\.(?:svg|png|jpe?g|gif|webp|ico|css|js|mjs|map|txt|woff2?|ttf|otf)$/i

function normalizePathname(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.replace(/\/+$/, "")
  }

  return pathname
}

export function isPublicApiPath(pathname: string): boolean {
  const path = normalizePathname(pathname)

  return PUBLIC_API_PATHS.has(path) || path.startsWith(PUBLIC_API_PREFIX)
}

export function isPublicPagePath(pathname: string): boolean {
  return PUBLIC_PAGE_PATHS.has(normalizePathname(pathname))
}

export function isStaticAssetPath(pathname: string): boolean {
  const path = normalizePathname(pathname)

  return (
    path.startsWith("/_next/") ||
    path === "/favicon.ico" ||
    STATIC_ASSET_PATTERN.test(path)
  )
}

export function decideRequest(input: {
  pathname: string
  isAuthenticated: boolean
}): RequestAccess {
  if (input.isAuthenticated) {
    return "allow"
  }

  if (
    isStaticAssetPath(input.pathname) ||
    isPublicPagePath(input.pathname) ||
    isPublicApiPath(input.pathname)
  ) {
    return "allow"
  }

  const path = normalizePathname(input.pathname)

  if (path === "/api" || path.startsWith("/api/")) {
    return "unauthorized-api"
  }

  return "redirect-to-sign-in"
}
