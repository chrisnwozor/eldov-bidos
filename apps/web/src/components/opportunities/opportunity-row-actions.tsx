"use client"

import Link from "next/link"
import {
  ArchiveIcon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  CopyIcon,
  EyeIcon,
  MoreHorizontalIcon,
  PencilIcon,
  SendIcon,
  ShieldCheckIcon,
} from "lucide-react"

import type { Opportunity } from "@/lib/data"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

/**
 * Shared row actions menu for the dashboard and the opportunities list.
 * Every action calls the existing repository through the parent handler or
 * navigates to a workflow page.
 */
export function OpportunityRowActionsMenu({
  opportunity,
  onEdit,
  onArchive,
  onDuplicate,
}: {
  opportunity: Opportunity
  onEdit?: (opportunity: Opportunity) => void
  onArchive?: (opportunity: Opportunity) => void
  onDuplicate?: (opportunity: Opportunity) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-md"
            aria-label={`Open actions for ${opportunity.title}`}
          />
        }
      >
        <MoreHorizontalIcon aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48 rounded-lg">
        <DropdownMenuItem
          render={<Link href={`/opportunities/${opportunity.id}`} />}
        >
          <EyeIcon aria-hidden="true" />
          Open record
        </DropdownMenuItem>
        {opportunity.stage === "Intake Review" ? (
          <DropdownMenuItem
            render={
              <Link href={`/opportunities/${opportunity.id}/intake-review`} />
            }
          >
            <ClipboardCheckIcon aria-hidden="true" />
            Review intake
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem
          render={
            <Link href={`/opportunities/${opportunity.id}/compliance-review`} />
          }
        >
          <ShieldCheckIcon aria-hidden="true" />
          Compliance review
        </DropdownMenuItem>
        <DropdownMenuItem
          render={
            <Link href={`/opportunities/${opportunity.id}/assessment`} />
          }
        >
          <ClipboardListIcon aria-hidden="true" />
          Bid assessment
        </DropdownMenuItem>
        <DropdownMenuItem
          render={
            <Link href={`/opportunities/${opportunity.id}/submission`} />
          }
        >
          <SendIcon aria-hidden="true" />
          Approvals & submission
        </DropdownMenuItem>
        {onEdit || onDuplicate ? <DropdownMenuSeparator /> : null}
        {onEdit ? (
          <DropdownMenuItem onClick={() => onEdit(opportunity)}>
            <PencilIcon aria-hidden="true" />
            Edit
          </DropdownMenuItem>
        ) : null}
        {onDuplicate ? (
          <DropdownMenuItem onClick={() => onDuplicate(opportunity)}>
            <CopyIcon aria-hidden="true" />
            Duplicate
          </DropdownMenuItem>
        ) : null}
        {onArchive ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onArchive(opportunity)}
            >
              <ArchiveIcon aria-hidden="true" />
              Archive
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
