import { createElement, type ReactNode } from "react"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children?: ReactNode }) =>
    createElement("a", { href }, children),
}))

import type { Opportunity } from "@/lib/data"
import { OpportunityRowActionsMenu } from "@/components/opportunities/opportunity-row-actions"

const opportunity: Opportunity = {
  id: "opp-bridge",
  reference: "LSMWI/BRG/2026/014",
  title: "Rehabilitation of Third Mainland Bridge Access Roads",
  agency: "Lagos State Ministry of Works and Infrastructure",
  category: "Civil Works",
  source: "State Procurement Notice",
  publicationDate: "2026-07-05",
  deadline: "2026-08-04",
  stage: "Technical Review",
  readiness: 78,
  owner: "Amina Okonkwo",
  estimatedValue: 4800000000,
  currency: "NGN",
  value: "NGN 4.8B",
  location: "Lagos",
  lastUpdated: "2026-07-30",
  description: "Road rehabilitation and drainage works.",
}

describe("OpportunityRowActionsMenu", () => {
  it("links the open action to the opportunity record", async () => {
    const browser = userEvent.setup()

    render(
      <OpportunityRowActionsMenu
        opportunity={opportunity}
        onEdit={vi.fn()}
        onArchive={vi.fn()}
      />
    )

    await browser.click(
      screen.getByRole("button", {
        name: `Open actions for ${opportunity.title}`,
      })
    )

    expect(
      (await screen.findByText("Open record")).closest("a")
    ).toHaveAttribute("href", `/opportunities/${opportunity.id}`)
    expect(
      (await screen.findByText("Compliance review")).closest("a")
    ).toHaveAttribute(
      "href",
      `/opportunities/${opportunity.id}/compliance-review`
    )
    expect(screen.queryByText("Review intake")).toBeNull()
  })

  it("links intake review only for intake review records", async () => {
    const browser = userEvent.setup()

    render(
      <OpportunityRowActionsMenu
        opportunity={{ ...opportunity, stage: "Intake Review" }}
        onEdit={vi.fn()}
        onArchive={vi.fn()}
      />
    )

    await browser.click(
      screen.getByRole("button", {
        name: `Open actions for ${opportunity.title}`,
      })
    )

    expect(
      (await screen.findByText("Review intake")).closest("a")
    ).toHaveAttribute(
      "href",
      `/opportunities/${opportunity.id}/intake-review`
    )
  })

  it("calls the edit handler with the opportunity", async () => {
    const browser = userEvent.setup()
    const onEdit = vi.fn()

    render(
      <OpportunityRowActionsMenu
        opportunity={opportunity}
        onEdit={onEdit}
        onArchive={vi.fn()}
      />
    )

    await browser.click(
      screen.getByRole("button", {
        name: `Open actions for ${opportunity.title}`,
      })
    )
    await browser.click(await screen.findByText("Edit"))

    expect(onEdit).toHaveBeenCalledWith(opportunity)
  })

  it("asks for confirmation before archiving", async () => {
    const browser = userEvent.setup()
    const onArchive = vi.fn()

    render(
      <OpportunityRowActionsMenu
        opportunity={opportunity}
        onEdit={vi.fn()}
        onArchive={onArchive}
      />
    )

    await browser.click(
      screen.getByRole("button", {
        name: `Open actions for ${opportunity.title}`,
      })
    )
    await browser.click(await screen.findByText("Archive"))

    expect(onArchive).not.toHaveBeenCalled()
    expect(
      await screen.findByRole("heading", { name: "Archive this opportunity?" })
    ).toBeInTheDocument()

    await browser.click(screen.getByRole("button", { name: "Keep active" }))

    expect(onArchive).not.toHaveBeenCalled()

    await browser.click(
      screen.getByRole("button", {
        name: `Open actions for ${opportunity.title}`,
      })
    )
    await browser.click(await screen.findByText("Archive"))
    await browser.click(
      screen.getByRole("button", { name: "Archive opportunity" })
    )

    expect(onArchive).toHaveBeenCalledWith(opportunity)
  })

  it("offers restore only for an archived record", async () => {
    const browser = userEvent.setup()
    const onRestore = vi.fn()

    render(
      <OpportunityRowActionsMenu
        opportunity={opportunity}
        isArchived
        onRestore={onRestore}
      />
    )

    await browser.click(
      screen.getByRole("button", {
        name: `Open actions for ${opportunity.title}`,
      })
    )

    expect(screen.queryByText("Open record")).toBeNull()
    expect(screen.queryByText("Archive")).toBeNull()

    await browser.click(await screen.findByText("Restore"))

    expect(onRestore).toHaveBeenCalledWith(opportunity)
  })

  it("omits edit and archive when the page has no handlers", async () => {
    const browser = userEvent.setup()

    render(<OpportunityRowActionsMenu opportunity={opportunity} />)

    await browser.click(
      screen.getByRole("button", {
        name: `Open actions for ${opportunity.title}`,
      })
    )

    expect(await screen.findByText("Open record")).toBeInTheDocument()
    expect(screen.queryByText("Edit")).toBeNull()
    expect(screen.queryByText("Archive")).toBeNull()
  })
})
