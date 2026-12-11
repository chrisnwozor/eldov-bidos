"use client"

import Link from "next/link"
import { useState } from "react"
import { ArrowLeftIcon, FileSignatureIcon, PencilIcon } from "lucide-react"

import { useOpportunities, selectOpportunity } from "@/lib/data"
import { AddOpportunityDialog } from "@/components/opportunities/add-opportunity-dialog"
import type { AddOpportunityFormValues } from "@/components/opportunities/add-opportunity-dialog"
import { buildOpportunityFromForm } from "@/components/opportunities/opportunity-utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  dateFormatter,
  deadlineStyles,
  getDeadlineHelper,
  getDeadlineStatus,
  stageStyles,
} from "@/components/opportunities/opportunity-utils"
import { OpportunityWorkflowNav } from "@/components/opportunities/opportunity-workflow-nav"
import { OpportunitySuppliersPanel } from "@/components/opportunities/opportunity-suppliers-panel"
import { cn } from "@/lib/utils"

export function OpportunityDetailClient({
  opportunityId,
}: {
  opportunityId: string
}) {
  const { state, isHydrated, updateOpportunity } = useOpportunities()
  const opportunity = selectOpportunity(state, opportunityId)
  const [isEditing, setIsEditing] = useState(false)

  function handleSaveOpportunity(values: AddOpportunityFormValues) {
    if (!opportunity) {
      return
    }

    void updateOpportunity(
      buildOpportunityFromForm(values, { base: opportunity })
    )
    setIsEditing(false)
  }

  if (!isHydrated) {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-72 w-full rounded-lg" />
      </div>
    )
  }

  if (!opportunity) {
    return (
      <section className="rounded-lg border border-zinc-200 bg-white p-6 shadow-xs">
        <p className="text-xs font-semibold uppercase text-amber-700">
          Opportunity record
        </p>
        <h1 className="mt-1 text-xl font-semibold text-zinc-950">
          Opportunity not found
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">
          This opportunity is not in the local demo store. It may have been
          archived in this browser.
        </p>
        <Button
          variant="outline"
          nativeButton={false}
          className="mt-4 rounded-lg bg-white"
          render={<Link href="/opportunities" />}
        >
          <ArrowLeftIcon aria-hidden="true" />
          Return to Opportunities
        </Button>
      </section>
    )
  }

  const deadlineStatus = getDeadlineStatus(opportunity)

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-col gap-4 border-b border-zinc-200 pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-3xl">
          <Button
            variant="ghost"
            className="mb-2 -ml-2 rounded-lg text-zinc-600"
            render={<Link href="/opportunities" />}
          >
            <ArrowLeftIcon aria-hidden="true" />
            Opportunities
          </Button>
          <h1 className="text-2xl font-semibold tracking-normal text-zinc-950 sm:text-[1.9rem]">
            {opportunity.title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">
            {opportunity.agency}
          </p>
          <OpportunityWorkflowNav opportunityId={opportunity.id} active="record" />
        </div>
        <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:flex-row">
          {opportunity.stage === "Submitted" ? (
            <Button
              variant="outline"
              nativeButton={false}
              className="w-full rounded-lg bg-white sm:w-auto"
              render={
                <Link
                  href={`/contracts?opportunityId=${encodeURIComponent(
                    opportunity.id
                  )}`}
                />
              }
            >
              <FileSignatureIcon aria-hidden="true" />
              Create contract
            </Button>
          ) : null}
          <Button
            className="w-full rounded-lg bg-slate-950 hover:bg-slate-800 sm:w-auto"
            onClick={() => setIsEditing(true)}
          >
            <PencilIcon aria-hidden="true" />
            Edit Opportunity
          </Button>
        </div>
      </section>

      <Card className="rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
        <CardHeader className="border-b border-zinc-200">
          <CardTitle>Opportunity Record</CardTitle>
          <CardDescription>
            Tender record for the selected opportunity. Use Edit to update the
            details, or a workflow tab to continue the bid.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <dl className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <DetailItem label="Reference" value={opportunity.reference} />
            <DetailItem label="Category" value={opportunity.category} />
            <DetailItem label="Owner" value={opportunity.owner} />
            <DetailItem label="Estimated Value" value={opportunity.value} />
            <DetailItem label="Location" value={opportunity.location} />
            <DetailItem
              label="Deadline"
              value={
                opportunity.deadline
                  ? dateFormatter.format(
                      new Date(`${opportunity.deadline}T00:00:00`)
                    )
                  : "Deadline pending"
              }
            />
            <div className="min-w-0">
              <dt className="text-xs font-semibold uppercase text-zinc-500">
                Stage
              </dt>
              <dd className="mt-1">
                <Badge
                  variant="outline"
                  className={cn(
                    "rounded-md font-medium",
                    stageStyles[opportunity.stage]
                  )}
                >
                  {opportunity.stage}
                </Badge>
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs font-semibold uppercase text-zinc-500">
                Deadline Status
              </dt>
              <dd className="mt-1">
                <Badge
                  variant="outline"
                  className={cn(
                    "rounded-md font-medium",
                    deadlineStyles[deadlineStatus]
                  )}
                >
                  {getDeadlineHelper(opportunity)}
                </Badge>
              </dd>
            </div>
            <div className="min-w-0 md:col-span-2 xl:col-span-3">
              <dt className="text-xs font-semibold uppercase text-zinc-500">
                Description
              </dt>
              <dd className="mt-1 text-sm leading-6 text-zinc-700">
                {opportunity.description}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <OpportunitySuppliersPanel opportunityId={opportunity.id} />

      <AddOpportunityDialog
        open={isEditing}
        onOpenChange={setIsEditing}
        onSave={handleSaveOpportunity}
        opportunity={opportunity}
      />
    </div>
  )
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold uppercase text-zinc-500">{label}</dt>
      <dd className="mt-1 truncate text-sm font-medium text-zinc-800">
        {value}
      </dd>
    </div>
  )
}
