import { afterEach, describe, expect, it } from "vitest"

import {
  getAllowedEmails,
  isEmailAllowed,
  isGoogleSignInAllowed,
  parseAllowedEmails,
} from "@/lib/auth/allow-list"

describe("parseAllowedEmails", () => {
  it("splits, trims and lower-cases the list", () => {
    expect(
      parseAllowedEmails(" Ops@Eldov.example, lead@eldov.example ,,")
    ).toEqual(["ops@eldov.example", "lead@eldov.example"])
  })

  it("drops entries that are not email addresses", () => {
    expect(parseAllowedEmails("ops@eldov.example,not-an-email")).toEqual([
      "ops@eldov.example",
    ])
  })

  it("returns an empty list for a missing or empty value", () => {
    expect(parseAllowedEmails(undefined)).toEqual([])
    expect(parseAllowedEmails(null)).toEqual([])
    expect(parseAllowedEmails("")).toEqual([])
    expect(parseAllowedEmails("  ,  ")).toEqual([])
  })
})

describe("isEmailAllowed", () => {
  const allowedEmails = parseAllowedEmails("ops@eldov.example,lead@eldov.example")

  it("allows an email that is on the list", () => {
    expect(isEmailAllowed("ops@eldov.example", allowedEmails)).toBe(true)
  })

  it("denies an email that is not on the list", () => {
    expect(isEmailAllowed("other@eldov.example", allowedEmails)).toBe(false)
    expect(isEmailAllowed("ops@eldov.example.evil", allowedEmails)).toBe(false)
  })

  it("matches case differences on both sides", () => {
    expect(isEmailAllowed("OPS@ELDOV.EXAMPLE", allowedEmails)).toBe(true)
    expect(isEmailAllowed("  Ops@Eldov.Example  ", allowedEmails)).toBe(true)
  })

  it("denies everyone when the list is empty", () => {
    expect(isEmailAllowed("ops@eldov.example", [])).toBe(false)
  })

  it("denies a missing or blank email", () => {
    expect(isEmailAllowed(null, allowedEmails)).toBe(false)
    expect(isEmailAllowed(undefined, allowedEmails)).toBe(false)
    expect(isEmailAllowed("   ", allowedEmails)).toBe(false)
  })
})

describe("isGoogleSignInAllowed", () => {
  const allowedEmails = parseAllowedEmails("ops@eldov.example")

  it("allows a verified Google email on the allow-list", () => {
    expect(
      isGoogleSignInAllowed({
        provider: "google",
        emailVerified: true,
        email: "Ops@Eldov.example",
        allowedEmails,
      })
    ).toBe(true)
  })

  it("denies a verified Google email that is not on the allow-list", () => {
    expect(
      isGoogleSignInAllowed({
        provider: "google",
        emailVerified: true,
        email: "other@eldov.example",
        allowedEmails,
      })
    ).toBe(false)
  })

  it("denies a Google account without a verified email", () => {
    expect(
      isGoogleSignInAllowed({
        provider: "google",
        emailVerified: false,
        email: "ops@eldov.example",
        allowedEmails,
      })
    ).toBe(false)
    expect(
      isGoogleSignInAllowed({
        provider: "google",
        emailVerified: undefined,
        email: "ops@eldov.example",
        allowedEmails,
      })
    ).toBe(false)
  })

  it("denies every account when the allow-list is empty", () => {
    expect(
      isGoogleSignInAllowed({
        provider: "google",
        emailVerified: true,
        email: "ops@eldov.example",
        allowedEmails: [],
      })
    ).toBe(false)
  })

  it("denies a provider other than Google", () => {
    expect(
      isGoogleSignInAllowed({
        provider: "credentials",
        emailVerified: true,
        email: "ops@eldov.example",
        allowedEmails,
      })
    ).toBe(false)
  })

  it("denies a profile without an email", () => {
    expect(
      isGoogleSignInAllowed({
        provider: "google",
        emailVerified: true,
        email: null,
        allowedEmails,
      })
    ).toBe(false)
  })
})

describe("getAllowedEmails", () => {
  const original = process.env.ALLOWED_EMAILS

  afterEach(() => {
    if (original === undefined) {
      delete process.env.ALLOWED_EMAILS
    } else {
      process.env.ALLOWED_EMAILS = original
    }
  })

  it("reads ALLOWED_EMAILS from the environment", () => {
    process.env.ALLOWED_EMAILS = "Ops@Eldov.example"

    expect(getAllowedEmails()).toEqual(["ops@eldov.example"])
    expect(
      isEmailAllowed("ops@eldov.example", getAllowedEmails())
    ).toBe(true)
  })

  it("fails closed when ALLOWED_EMAILS is missing", () => {
    delete process.env.ALLOWED_EMAILS

    expect(getAllowedEmails()).toEqual([])
    expect(isEmailAllowed("ops@eldov.example", getAllowedEmails())).toBe(false)
  })
})
