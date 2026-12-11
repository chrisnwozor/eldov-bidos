"use client"

import Link from "next/link"
import { useState } from "react"
import {
  ArchiveIcon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  CopyIcon,
  EyeIcon,
  MoreHorizontalIcon,
  PencilIcon,
  RotateCcwIcon,
  SendIcon,
  ShieldCheckIcon,
  Undo2Icon,
} from "lucide-react"

import type { Opportunity } from "@/lib/data"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
 * navigates to a workflow page. Archiving asks for confirmation first.
 */
export function OpportunityRowActionsMenu({
  opportunity,
  onEdit,
  onArchive,
  onDuplicate,
  onRestore,
  isArchived = false,
}: {
  opportunity: Opportunity
  onEdit?: (opportunity: Opportunity) => void
  onArchive?: (opportunity: Opportunity) => void
  onDuplicate?: (opportunity: Opportunity) => void
  onRestore?: (opportunity: Opportunity) => void
  /** Archived records only offer restore. */
  isArchived?: boolean
}) {
  const [isArchiveDialogOpen, setIsArchiveDialogOpen] = useState(false)

  return (
    <>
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
          {isArchived ? (
            <DropdownMenuItem
              onClick={() => onRestore?.(opportunity)}
              disabled={!onRestore}
            >
              <RotateCcwIcon aria-hidden="true" />
              Restore
            </DropdownMenuItem>
          ) : (
            <>
              <DropdownMenuItem
                render={<Link href={`/opportunities/${opportunity.id}`} />}
              >
                <EyeIcon aria-hidden="true" />
                Open record
              </DropdownMenuItem>
              {opportunity.stage === "Intake Review" ? (
                <DropdownMenuItem
                  render={
                    <Link
                      href={`/opportunities/${opportunity.id}/intake-review`}
                    />
                  }
                >
                  <ClipboardCheckIcon aria-hidden="true" />
                  Review intake
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem
                render={
                  <Link
                    href={`/opportunities/${opportunity.id}/compliance-review`}
                  />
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
                    onClick={() => setIsArchiveDialogOpen(true)}
                  >
                    <ArchiveIcon aria-hidden="true" />
                    Archive
                  </DropdownMenuItem>
                </>
              ) : null}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={isArchiveDialogOpen} onOpenChange={setIsArchiveDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader className="pr-12">
            <DialogTitle>Archive this opportunity?</DialogTitle>
            <DialogDescription>
              {opportunity.title} moves out of the active pipeline. Its records
              stay stored and you can restore it from the Archived view.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-lg bg-white"
              onClick={() => setIsArchiveDialogOpen(false)}
            >
              <Undo2Icon aria-hidden="true" />
              Keep active
            </Button>
            <Button
              type="button"
              className="rounded-lg bg-slate-950 hover:bg-slate-800"
              onClick={() => {
                setIsArchiveDialogOpen(false)
                onArchive?.(opportunity)
              }}
            >
              <ArchiveIcon aria-hidden="true" />
              Archive opportunity
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
