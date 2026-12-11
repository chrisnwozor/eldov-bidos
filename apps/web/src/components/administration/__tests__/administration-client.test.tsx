import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { AdministrationClient } from "@/components/administration/administration-client"

const users = [
  { email: "admin@eldov.example", isAdmin: true },
  { email: "member@eldov.example", isAdmin: false },
]

describe("AdministrationClient", () => {
  it("shows the four administrator tabs and no placeholder badge", () => {
    render(<AdministrationClient users={users} currentEmail="admin@eldov.example" />)

    expect(
      screen.getByRole("tab", { name: /activity/i })
    ).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: /users/i })).toBeInTheDocument()
    expect(
      screen.getByRole("tab", { name: /data export/i })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("tab", { name: /system status/i })
    ).toBeInTheDocument()
    expect(screen.queryByText("Shell route")).not.toBeInTheDocument()
  })

  it("lists allowed users and marks administrators on the Users tab", async () => {
    const user = userEvent.setup()

    render(<AdministrationClient users={users} currentEmail="admin@eldov.example" />)

    await user.click(screen.getByRole("tab", { name: /users/i }))

    expect(screen.getAllByText("admin@eldov.example").length).toBeGreaterThan(0)
    expect(screen.getAllByText("member@eldov.example").length).toBeGreaterThan(0)
    expect(screen.getAllByText("admin").length).toBeGreaterThan(0)
    expect(
      screen.getByText(/Access is managed in infrastructure \(Terraform\)/)
    ).toBeInTheDocument()
  })

  it("links each export dataset to its CSV route", async () => {
    const user = userEvent.setup()

    render(<AdministrationClient users={users} currentEmail="admin@eldov.example" />)

    await user.click(screen.getByRole("tab", { name: /data export/i }))

    expect(
      screen.getByRole("link", {
        name: /Download Opportunities \(active and archived\) as CSV/,
      })
    ).toHaveAttribute("href", "/api/admin/exports/opportunities")
    expect(
      screen.getByRole("link", { name: /Download Contract milestones as CSV/ })
    ).toHaveAttribute("href", "/api/admin/exports/contract-milestones")
  })
})
