"use client"

import Link from "next/link"
import { ClipboardListIcon, MoreHorizontalIcon } from "lucide-react"

import type { Opportunity, OpportunityStage } from "@/lib/mock-data"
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
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

const dateFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "2-digit",
  month: "short",
  year: "numeric",
})

const stageStyles: Record<OpportunityStage, string> = {
  Intake: "border-slate-200 bg-slate-50 text-slate-700",
  "Intake Review": "border-amber-200 bg-amber-50 text-amber-800",
  Assessment: "border-blue-200 bg-blue-50 text-blue-800",
  Preparation: "border-emerald-200 bg-emerald-50 text-emerald-800",
  Qualification: "border-slate-200 bg-slate-50 text-slate-700",
  "Compliance Pack": "border-amber-200 bg-amber-50 text-amber-800",
  "Technical Review": "border-blue-200 bg-blue-50 text-blue-800",
  "Pricing Review": "border-violet-200 bg-violet-50 text-violet-800",
  "Awaiting Approval": "border-emerald-200 bg-emerald-50 text-emerald-800",
  "Ready to Submit": "border-emerald-300 bg-emerald-50 text-emerald-800",
  "On Hold": "border-zinc-300 bg-zinc-100 text-zinc-700",
  Declined: "border-red-200 bg-red-50 text-red-700",
  Submitted: "border-zinc-200 bg-zinc-50 text-zinc-700",
}

function getReadinessClass(readiness: number) {
  if (readiness >= 85) {
    return "bg-emerald-600"
  }

  if (readiness >= 65) {
    return "bg-amber-500"
  }

  return "bg-red-600"
}

function getOwnerInitials(owner: string) {
  return owner
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

export function OpportunitiesTable({
  opportunities,
}: {
  opportunities: readonly Opportunity[]
}) {
  return (
    <Card className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
      <CardHeader className="border-b border-zinc-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <CardTitle className="text-base font-semibold tracking-normal text-zinc-950">
            Active Opportunities
          </CardTitle>
          <CardDescription className="mt-1 text-sm text-zinc-500">
            {opportunities.length} priority tenders sorted by nearest deadline.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="min-w-0 p-0">
        <Table
          className="min-w-[920px] table-fixed"
          containerClassName="max-h-[520px] overflow-auto rounded-b-lg"
        >
          <TableCaption className="sr-only">
            Active tender opportunities, readiness, owners, and next actions.
          </TableCaption>
          <TableHeader className="sticky top-0 z-10">
            <TableRow className="border-zinc-200 bg-zinc-50 hover:bg-zinc-50">
              <TableHead className="w-[30%] px-4 text-xs font-semibold uppercase text-zinc-500">
                Opportunity
              </TableHead>
              <TableHead className="w-[21%] text-xs font-semibold uppercase text-zinc-500">
                Agency
              </TableHead>
              <TableHead className="w-[12%] text-xs font-semibold uppercase text-zinc-500">
                Deadline
              </TableHead>
              <TableHead className="w-[15%] text-xs font-semibold uppercase text-zinc-500">
                Stage
              </TableHead>
              <TableHead className="w-[14%] text-xs font-semibold uppercase text-zinc-500">
                Readiness
              </TableHead>
              <TableHead className="w-[8%] text-xs font-semibold uppercase text-zinc-500">
                Owner
              </TableHead>
              <TableHead className="w-12 px-4 text-right text-xs font-semibold uppercase text-zinc-500">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {opportunities.map((opportunity) => (
              <TableRow
                key={opportunity.id}
                className="border-zinc-200 hover:bg-zinc-50/80"
              >
                <TableCell className="whitespace-normal px-4 py-3">
                  <div className="min-w-0">
                    <div className="truncate font-medium leading-5 text-zinc-950">
                      {opportunity.title}
                    </div>
                    <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500">
                      <span className="font-medium text-zinc-600">
                        {opportunity.reference}
                      </span>
                      <span aria-hidden="true" className="text-zinc-300">
                        /
                      </span>
                      <span>{opportunity.value}</span>
                      <span aria-hidden="true" className="text-zinc-300">
                        /
                      </span>
                      <span>{opportunity.location}</span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="whitespace-normal py-3">
                  <span className="block min-w-0 truncate text-sm text-zinc-700">
                    {opportunity.agency}
                  </span>
                </TableCell>
                <TableCell className="py-3 text-sm tabular-nums text-zinc-700">
                  {dateFormatter.format(
                    new Date(`${opportunity.deadline}T00:00:00`)
                  )}
                </TableCell>
                <TableCell className="py-3">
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
                <TableCell className="py-3">
                  <div
                    className="flex min-w-0 items-center gap-2"
                    aria-label={`${opportunity.readiness}% readiness for ${opportunity.title}`}
                  >
                    <div
                      aria-hidden="true"
                      className="h-1.5 min-w-16 flex-1 overflow-hidden rounded-full bg-zinc-100"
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
                <TableCell className="py-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <Avatar size="sm" className="bg-slate-100">
                      <AvatarFallback className="bg-slate-100 text-[11px] font-semibold text-slate-700">
                        {getOwnerInitials(opportunity.owner)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="sr-only">{opportunity.owner}</span>
                    <span
                      aria-hidden="true"
                      className="hidden min-w-0 truncate text-sm text-zinc-700 2xl:block"
                    >
                      {opportunity.owner}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="px-4 py-3 text-right">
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
                      <DropdownMenuItem render={<Link href={`/opportunities/${opportunity.id}`} />}>
                        Open Record
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        render={
                          <Link
                            href={`/opportunities/${opportunity.id}/assessment`}
                          />
                        }
                      >
                        <ClipboardListIcon aria-hidden="true" />
                        Bid Assessment
                      </DropdownMenuItem>
                      <DropdownMenuItem>Assign Owner</DropdownMenuItem>
                      <DropdownMenuItem>Update Stage</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem>Export Summary</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
