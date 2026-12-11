import { afterEach, describe, expect, it } from "vitest"

import { getAdminEmails, isAdminEmail } from "@/lib/auth/admin"
import { parseAllowedEmails } from "@/lib/auth/allow-list"

describe("getAdminEmails", () => {
  const original = process.env.ADMIN_EMAILS

  afterEach(() => {
    if (original === undefined) {
      delete process.env.ADMIN_EMAILS
    } else {
      process.env.ADMIN_EMAILS = original
    }
  })

  it("reads a comma-separated, case-insensitive list", () => {
    process.env.ADMIN_EMAILS = " Admin@Eldov.Example , lead@eldov.example "

    expect(getAdminEmails()).toEqual([
      "admin@eldov.example",
      "lead@eldov.example",
    ])
  })

  it("fails closed when ADMIN_EMAILS is missing or empty", () => {
    delete process.env.ADMIN_EMAILS
    expect(getAdminEmails()).toEqual([])
    expect(isAdminEmail("admin@eldov.example", getAdminEmails())).toBe(false)

    process.env.ADMIN_EMAILS = ""
    expect(getAdminEmails()).toEqual([])
    expect(isAdminEmail("admin@eldov.example", getAdminEmails())).toBe(false)
  })
})

describe("isAdminEmail", () => {
  const adminEmails = parseAllowedEmails("admin@eldov.example")

  it("allows an administrator on the list", () => {
    expect(isAdminEmail("admin@eldov.example", adminEmails)).toBe(true)
  })

  it("matches case differences and trims whitespace", () => {
    expect(isAdminEmail("ADMIN@ELDOV.EXAMPLE", adminEmails)).toBe(true)
    expect(isAdminEmail("  Admin@Eldov.Example  ", adminEmails)).toBe(true)
  })

  it("denies a signed-in user who is not an administrator", () => {
    expect(isAdminEmail("member@eldov.example", adminEmails)).toBe(false)
  })

  it("denies everyone when the administrator list is empty", () => {
    expect(isAdminEmail("admin@eldov.example", [])).toBe(false)
  })

  it("denies a missing or blank email", () => {
    expect(isAdminEmail(null, adminEmails)).toBe(false)
    expect(isAdminEmail(undefined, adminEmails)).toBe(false)
    expect(isAdminEmail("   ", adminEmails)).toBe(false)
  })
})
