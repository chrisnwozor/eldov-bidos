/**
 * Request policy for the Next.js proxy (`src/proxy.ts`).
 *
 * Everything requires a session except:
 * - `/api/health` and `/api/auth/*`
 * - the sign-in and access-denied pages
 * - Next.js internals and static assets
 *
 * `/administration` and `/api/admin/*` also require administrator access. A
 * signed-in non-administrator gets a page redirect to `/access-denied` and a
 * 403 JSON response from the admin API. This module is pure so the policy can
 * be tested without a running server.
 */

export type RequestAccess =
  | "allow"
  | "redirect-to-sign-in"
  | "unauthorized-api"
  | "redirect-to-access-denied"
  | "forbidden-api"

const PUBLIC_PAGE_PATHS = new Set(["/sign-in", "/access-denied"])
const PUBLIC_API_PATHS = new Set(["/api/health"])
const PUBLIC_API_PREFIX = "/api/auth/"
const ADMIN_PAGE_PREFIX = "/administration"
const ADMIN_API_PREFIX = "/api/admin"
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

/** Administrator-only pages and API routes. */
export function isAdminOnlyPath(pathname: string): boolean {
  const path = normalizePathname(pathname)

  return (
    path === ADMIN_PAGE_PREFIX ||
    path.startsWith(`${ADMIN_PAGE_PREFIX}/`) ||
    path === ADMIN_API_PREFIX ||
    path.startsWith(`${ADMIN_API_PREFIX}/`)
  )
}

export function decideRequest(input: {
  pathname: string
  isAuthenticated: boolean
  isAdmin?: boolean
}): RequestAccess {
  const path = normalizePathname(input.pathname)

  if (input.isAuthenticated) {
    if (isAdminOnlyPath(path) && input.isAdmin !== true) {
      return path === "/api" || path.startsWith("/api/")
        ? "forbidden-api"
        : "redirect-to-access-denied"
    }

    return "allow"
  }

  if (
    isStaticAssetPath(path) ||
    isPublicPagePath(path) ||
    isPublicApiPath(path)
  ) {
    return "allow"
  }

  if (path === "/api" || path.startsWith("/api/")) {
    return "unauthorized-api"
  }

  return "redirect-to-sign-in"
}
