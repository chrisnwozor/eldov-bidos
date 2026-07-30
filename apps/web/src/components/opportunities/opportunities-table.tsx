"use client"

import { useRouter } from "next/navigation"
import {
  ArchiveIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  CopyIcon,
  EyeIcon,
  FileTextIcon,
  MoreHorizontalIcon,
  PencilIcon,
  SearchIcon,
  SendIcon,
  ShieldCheckIcon,
} from "lucide-react"

import type { Opportunity } from "@/lib/mock-data"
import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  dateFormatter,
  deadlineStyles,
  getDeadlineHelper,
  getDeadlineStatus,
  getOwnerInitials,
  getReadinessClass,
  stageStyles,
} from "@/components/opportunities/opportunity-utils"

export type DeadlineSortDirection = "asc" | "desc"

export function OpportunitiesTable({
  opportunities,
  totalCount,
  deadlineSort,
  onDeadlineSortChange,
  onDuplicate,
  onArchive,
}: {
  opportunities: readonly Opportunity[]
  totalCount: number
  deadlineSort: DeadlineSortDirection
  onDeadlineSortChange: (direction: DeadlineSortDirection) => void
  onDuplicate: (opportunity: Opportunity) => void
  onArchive: (opportunityId: string) => void
}) {
  const router = useRouter()

  function getOpportunityHref(opportunity: Opportunity) {
    if (opportunity.stage === "Intake Review") {
      return `/opportunities/${opportunity.id}/intake-review`
    }

    return `/opportunities/${opportunity.id}`
  }

  function navigateToOpportunity(opportunity: Opportunity) {
    router.push(getOpportunityHref(opportunity))
  }

  function handleRowKeyDown(
    event: React.KeyboardEvent<HTMLTableRowElement>,
    opportunity: Opportunity
  ) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      navigateToOpportunity(opportunity)
    }
  }

  return (
    <Card className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
      <CardHeader className="border-b border-zinc-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <CardTitle className="text-base font-semibold tracking-normal text-zinc-950">
            Tender Opportunities
          </CardTitle>
          <CardDescription className="mt-1 text-sm text-zinc-500">
            Showing {opportunities.length} of {totalCount} tender records.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="min-w-0 p-0">
        <Table
          className="min-w-[1180px] table-fixed"
          containerClassName="max-h-[620px] overflow-auto rounded-b-lg"
        >
          <TableCaption className="sr-only">
            Government tender opportunities with agencies, categories,
            deadlines, stages, readiness, owners and actions.
          </TableCaption>
          <TableHeader className="sticky top-0 z-10">
            <TableRow className="border-zinc-200 bg-zinc-50 hover:bg-zinc-50">
              <TableHead className="w-[290px] px-4 text-xs font-semibold uppercase text-zinc-500">
                Tender
              </TableHead>
              <TableHead className="w-[220px] text-xs font-semibold uppercase text-zinc-500">
                Procuring Agency
              </TableHead>
              <TableHead className="w-[150px] text-xs font-semibold uppercase text-zinc-500">
                Category
              </TableHead>
              <TableHead className="w-[150px] text-xs font-semibold uppercase text-zinc-500">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="-ml-2 h-7 rounded-md px-2 text-xs font-semibold uppercase text-zinc-500 hover:text-zinc-950"
                  onClick={() =>
                    onDeadlineSortChange(
                      deadlineSort === "asc" ? "desc" : "asc"
                    )
                  }
                  aria-label={`Sort deadline ${
                    deadlineSort === "asc" ? "descending" : "ascending"
                  }`}
                >
                  Deadline
                  {deadlineSort === "asc" ? (
                    <ArrowUpIcon aria-hidden="true" />
                  ) : (
                    <ArrowDownIcon aria-hidden="true" />
                  )}
                </Button>
              </TableHead>
              <TableHead className="w-[155px] text-xs font-semibold uppercase text-zinc-500">
                Stage
              </TableHead>
              <TableHead className="w-[135px] text-xs font-semibold uppercase text-zinc-500">
                Readiness
              </TableHead>
              <TableHead className="w-[145px] text-xs font-semibold uppercase text-zinc-500">
                Owner
              </TableHead>
              <TableHead className="w-[120px] text-xs font-semibold uppercase text-zinc-500">
                Last Updated
              </TableHead>
              <TableHead className="sticky right-0 z-20 w-14 bg-zinc-50 px-4 text-right text-xs font-semibold uppercase text-zinc-500 shadow-[-1px_0_0_#e4e4e7]">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {opportunities.length === 0 ? (
              <TableRow className="border-zinc-200 hover:bg-transparent">
                <TableCell colSpan={9} className="px-4 py-14">
                  <div className="mx-auto flex max-w-md flex-col items-center text-center">
                    <span
                      aria-hidden="true"
                      className="flex size-10 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500"
                    >
                      <SearchIcon className="size-5" />
                    </span>
                    <h2 className="mt-3 text-sm font-semibold text-zinc-950">
                      No opportunities match these filters
                    </h2>
                    <p className="mt-1 text-sm leading-6 text-zinc-500">
                      Clear or adjust the search, stage, category, owner or
                      deadline filter to review the tender pipeline.
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              opportunities.map((opportunity) => {
                const deadlineStatus = getDeadlineStatus(opportunity)
                const deadlineHelper = getDeadlineHelper(opportunity)
                const deadlineIsCritical =
                  Boolean(opportunity.deadline) &&
                  (deadlineStatus === "Overdue" || deadlineStatus === "Urgent")
                const hasDetailRoute = true
                const canReviewIntake = opportunity.stage === "Intake Review"

                return (
                  <TableRow
                    key={opportunity.id}
                    tabIndex={hasDetailRoute ? 0 : undefined}
                    role={hasDetailRoute ? "link" : undefined}
                    aria-label={`Open ${opportunity.title}`}
                    onClick={() => navigateToOpportunity(opportunity)}
                    onKeyDown={(event) =>
                      handleRowKeyDown(event, opportunity)
                    }
                    className={cn(
                      "group border-zinc-200 outline-none hover:bg-zinc-50/80 focus-visible:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-amber-500/50",
                      hasDetailRoute && "cursor-pointer"
                    )}
                  >
                    <TableCell className="whitespace-normal px-4 py-2.5">
                      <div className="min-w-0">
                        <div className="truncate font-medium leading-5 text-zinc-950">
                          {opportunity.title}
                        </div>
                        {opportunity.uploadedFileName ? (
                          <div className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-slate-600">
                            <FileTextIcon
                              aria-hidden="true"
                              className="size-3.5 shrink-0 text-slate-500"
                            />
                            <span className="truncate">
                              {opportunity.uploadedFileName}
                            </span>
                          </div>
                        ) : null}
                        <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500">
                          <span className="font-medium text-zinc-600">
                            {opportunity.reference}
                          </span>
                          {opportunity.lotNumber ? (
                            <>
                              <span aria-hidden="true" className="text-zinc-300">
                                /
                              </span>
                              <span>{opportunity.lotNumber}</span>
                            </>
                          ) : null}
                          {opportunity.isTemporary ? (
                            <>
                              <span aria-hidden="true" className="text-zinc-300">
                                /
                              </span>
                              <span>{opportunity.source}</span>
                            </>
                          ) : null}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-normal py-2.5">
                      <span className="block min-w-0 truncate text-sm text-zinc-700">
                        {opportunity.agency}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-normal py-2.5">
                      <span className="block min-w-0 truncate text-sm text-zinc-700">
                        {opportunity.category}
                      </span>
                    </TableCell>
                    <TableCell className="py-2.5">
                      <div className="flex min-w-0 flex-col items-start gap-1">
                        <span
                          className={cn(
                            "text-sm font-medium tabular-nums text-zinc-800",
                            deadlineIsCritical && "text-red-700"
                          )}
                        >
                          {opportunity.deadline
                            ? dateFormatter.format(
                                new Date(`${opportunity.deadline}T00:00:00`)
                              )
                            : "Pending review"}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn(
                            "h-5 rounded-md px-1.5 text-[11px] font-medium",
                            deadlineStyles[deadlineStatus]
                          )}
                        >
                          {deadlineHelper}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="py-2.5">
                      <Badge
                        variant="outline"
                        className={cn(
                          "rounded-md font-medium",
                          stageStyles[opportunity.stage]
                        )}
                      >
                        {opportunity.stage}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-2.5">
                      <div
                        className="flex min-w-0 items-center gap-2"
                        aria-label={`${opportunity.readiness}% readiness for ${opportunity.title}`}
                      >
                        <div
                          aria-hidden="true"
                          className="h-1.5 min-w-14 flex-1 overflow-hidden rounded-full bg-zinc-100"
                        >
                          <div
                            className={cn(
                              "h-full rounded-full",
                              getReadinessClass(opportunity.readiness)
                            )}
                            style={{ width: `${opportunity.readiness}%` }}
                          />
                        </div>
                        <span className="w-8 text-right text-xs font-medium tabular-nums text-zinc-700">
                          {opportunity.readiness}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="py-2.5">
                      <div className="flex min-w-0 items-center gap-2">
                        <Avatar size="sm" className="bg-slate-100">
                          <AvatarFallback className="bg-slate-100 text-[11px] font-semibold text-slate-700">
                            {getOwnerInitials(opportunity.owner)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="min-w-0 truncate text-sm text-zinc-700">
                          {opportunity.owner}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="py-2.5 text-sm tabular-nums text-zinc-600">
                      {dateFormatter.format(
                        new Date(`${opportunity.lastUpdated}T00:00:00`)
                      )}
                    </TableCell>
                    <TableCell
                      className="sticky right-0 z-[1] bg-white px-4 py-2.5 text-right shadow-[-1px_0_0_#e4e4e7] group-hover:bg-zinc-50 group-focus-visible:bg-zinc-50"
                      onClick={(event) => event.stopPropagation()}
                    >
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
                          <DropdownMenuContent align="end" className="w-44 rounded-lg">
                          {canReviewIntake ? (
                            <DropdownMenuItem
                              onClick={() =>
                                router.push(
                                  `/opportunities/${opportunity.id}/intake-review`
                                )
                              }
                            >
                              <ClipboardCheckIcon aria-hidden="true" />
                              Review intake
                            </DropdownMenuItem>
                          ) : null}
                          <DropdownMenuItem
                            onClick={() =>
                              router.push(
                                `/opportunities/${opportunity.id}/compliance-review`
                              )
                            }
                          >
                            <ShieldCheckIcon aria-hidden="true" />
                            Compliance Review
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() =>
                              router.push(
                                `/opportunities/${opportunity.id}/assessment`
                              )
                            }
                          >
                            <ClipboardListIcon aria-hidden="true" />
                            Bid Assessment
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() =>
                              router.push(
                                `/opportunities/${opportunity.id}/submission`
                              )
                            }
                          >
                            <SendIcon aria-hidden="true" />
                            Approvals & Submission
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => navigateToOpportunity(opportunity)}
                            disabled={!hasDetailRoute}
                          >
                            <EyeIcon aria-hidden="true" />
                            View
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() =>
                              hasDetailRoute
                                ? router.push(
                                    `/opportunities/${opportunity.id}?mode=edit`
                                  )
                                : undefined
                            }
                            disabled={!hasDetailRoute}
                          >
                            <PencilIcon aria-hidden="true" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onDuplicate(opportunity)}>
                            <CopyIcon aria-hidden="true" />
                            Duplicate
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => onArchive(opportunity.id)}
                          >
                            <ArchiveIcon aria-hidden="true" />
                            Archive
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

export function OpportunitiesTableSkeleton() {
  return (
    <Card className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
      <CardHeader className="border-b border-zinc-200 px-4 py-4">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="mt-2 h-4 w-64 max-w-full" />
      </CardHeader>
      <CardContent className="min-w-0 p-0">
        <Table
          className="min-w-[1180px] table-fixed"
          containerClassName="overflow-auto rounded-b-lg"
        >
          <TableCaption className="sr-only">
            Loading tender opportunities.
          </TableCaption>
          <TableHeader>
            <TableRow className="border-zinc-200 bg-zinc-50 hover:bg-zinc-50">
              {[
                "Tender",
                "Agency",
                "Category",
                "Deadline",
                "Stage",
                "Readiness",
                "Owner",
                "Updated",
                "Actions",
              ].map((heading) => (
                <TableHead
                  key={heading}
                  className="px-4 text-xs font-semibold uppercase text-zinc-500"
                >
                  {heading}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 6 }, (_, index) => (
              <TableRow key={index} className="border-zinc-200">
                {Array.from({ length: 9 }, (_, cellIndex) => (
                  <TableCell key={cellIndex} className="px-4 py-3">
                    <Skeleton
                      className={cn(
                        "h-4",
                        cellIndex === 0 && "w-56",
                        cellIndex === 1 && "w-44",
                        cellIndex > 1 && cellIndex < 8 && "w-24",
                        cellIndex === 8 && "ml-auto w-7"
                      )}
                    />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
