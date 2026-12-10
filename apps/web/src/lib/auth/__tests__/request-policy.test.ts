import { describe, expect, it } from "vitest"

import { decideRequest } from "@/lib/auth/request-policy"

function decide(pathname: string, isAuthenticated = false) {
  return decideRequest({ pathname, isAuthenticated })
}

describe("proxy request policy", () => {
  it("redirects anonymous page requests to sign-in", () => {
    expect(decide("/")).toBe("redirect-to-sign-in")
    expect(decide("/opportunities")).toBe("redirect-to-sign-in")
    expect(decide("/opportunities/opp-1/assessment")).toBe(
      "redirect-to-sign-in"
    )
    expect(decide("/compliance/")).toBe("redirect-to-sign-in")
  })

  it("returns 401 for anonymous API requests", () => {
    expect(decide("/api/opportunities")).toBe("unauthorized-api")
    expect(decide("/api/opportunities/opp-1")).toBe("unauthorized-api")
    expect(decide("/api/compliance-documents")).toBe("unauthorized-api")
    expect(decide("/api/unknown")).toBe("unauthorized-api")
  })

  it("keeps the health endpoint public", () => {
    expect(decide("/api/health")).toBe("allow")
  })

  it("keeps Auth.js endpoints public", () => {
    expect(decide("/api/auth/session")).toBe("allow")
    expect(decide("/api/auth/callback/google")).toBe("allow")
    expect(decide("/api/auth/signout")).toBe("allow")
  })

  it("keeps the sign-in and access-denied pages public", () => {
    expect(decide("/sign-in")).toBe("allow")
    expect(decide("/sign-in/")).toBe("allow")
    expect(decide("/access-denied")).toBe("allow")
  })

  it("keeps Next.js internals and static assets public", () => {
    expect(decide("/_next/static/chunks/app.js")).toBe("allow")
    expect(decide("/favicon.ico")).toBe("allow")
    expect(decide("/demo-documents/rivers-state-tender.jpg")).toBe("allow")
  })

  it("allows authenticated requests everywhere", () => {
    expect(decide("/", true)).toBe("allow")
    expect(decide("/api/opportunities", true)).toBe("allow")
  })
})
