import { createElement, type ReactNode } from "react"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { signOutMock } = vi.hoisted(() => ({
  signOutMock: vi.fn(),
}))

vi.mock("next-auth/react", () => ({
  signOut: signOutMock,
}))

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children?: ReactNode }) =>
    createElement("a", { href }, children),
}))

// Base UI only renders AvatarImage after the browser loads the file, and jsdom
// never loads images. Use light stand-ins so the test can assert the src that
// the menu passes for the Google avatar.
vi.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  AvatarImage: ({ src }: { src: string }) =>
    createElement("img", { "data-testid": "avatar-image", alt: "", src }),
  AvatarFallback: ({ children }: { children?: ReactNode }) => (
    <span data-testid="avatar-fallback">{children}</span>
  ),
}))

import { UserMenu } from "@/components/layout/user-menu"

const user = {
  name: "Amina Okonkwo",
  email: "amina@eldov.example",
  image: "https://lh3.googleusercontent.com/a/avatar.jpg",
}

describe("UserMenu", () => {
  beforeEach(() => {
    signOutMock.mockReset()
  })

  it("shows the signed-in name, email and Google avatar", () => {
    render(<UserMenu user={user} />)

    expect(screen.getByText("Amina Okonkwo")).toBeInTheDocument()
    expect(screen.getByText("amina@eldov.example")).toBeInTheDocument()
    expect(screen.getByTestId("avatar-image")).toHaveAttribute(
      "src",
      "https://lh3.googleusercontent.com/a/avatar.jpg"
    )
  })

  it("falls back to the email and initials when the name or image is missing", () => {
    render(<UserMenu user={{ name: null, email: user.email, image: null }} />)

    expect(screen.getAllByText("amina@eldov.example").length).toBeGreaterThan(0)
    expect(screen.queryByTestId("avatar-image")).toBeNull()
    expect(screen.getByTestId("avatar-fallback")).toHaveTextContent("AM")
  })

  it("links Profile to the profile page", async () => {
    const browser = userEvent.setup()

    render(<UserMenu user={user} />)

    await browser.click(
      screen.getByRole("button", { name: "Open user profile menu" })
    )

    expect((await screen.findByText("Profile")).closest("a")).toHaveAttribute(
      "href",
      "/profile"
    )
  })

  it("links Support to the configured support address", async () => {
    const browser = userEvent.setup()

    render(<UserMenu user={user} supportEmail="support@eldov.example" />)

    await browser.click(
      screen.getByRole("button", { name: "Open user profile menu" })
    )

    expect((await screen.findByText("Support")).closest("a")).toHaveAttribute(
      "href",
      "mailto:support@eldov.example"
    )
  })

  it("hides Support and Workspace Settings when they are not available", async () => {
    const browser = userEvent.setup()

    render(<UserMenu user={user} supportEmail={null} />)

    await browser.click(
      screen.getByRole("button", { name: "Open user profile menu" })
    )

    expect(await screen.findByText("Sign out")).toBeInTheDocument()
    expect(screen.queryByText("Support")).toBeNull()
    expect(screen.queryByText("Workspace Settings")).toBeNull()
  })

  it("signs out from the user menu", async () => {
    const browser = userEvent.setup()

    render(<UserMenu user={user} />)

    await browser.click(
      screen.getByRole("button", { name: "Open user profile menu" })
    )
    await browser.click(await screen.findByText("Sign out"))

    expect(signOutMock).toHaveBeenCalledWith({ redirectTo: "/sign-in" })
  })
})
