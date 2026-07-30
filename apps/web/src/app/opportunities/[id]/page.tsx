import Link from "next/link"
import { notFound } from "next/navigation"
import {
  ArrowLeftIcon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  ShieldCheckIcon,
} from "lucide-react"

import { activeOpportunities } from "@/lib/mock-data"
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
  dateFormatter,
  deadlineStyles,
  getDeadlineHelper,
  getDeadlineStatus,
  stageStyles,
} from "@/components/opportunities/opportunity-utils"
import { cn } from "@/lib/utils"

export default async function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const opportunity = activeOpportunities.find((item) => item.id === id)

  if (!opportunity) {
    notFound()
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
          <div className="mt-3 flex min-w-0 flex-wrap gap-2">
            {opportunity.stage === "Intake Review" ? (
              <Button
                variant="outline"
                nativeButton={false}
                className="rounded-lg bg-white"
                render={
                  <Link href={`/opportunities/${opportunity.id}/intake-review`} />
                }
              >
                <ClipboardCheckIcon aria-hidden="true" />
                Intake Review
              </Button>
            ) : null}
            <Button
              nativeButton={false}
              className="rounded-lg bg-slate-950 hover:bg-slate-800"
              render={
                <Link href={`/opportunities/${opportunity.id}/assessment`} />
              }
            >
              <ClipboardListIcon aria-hidden="true" />
              Bid Assessment
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              className="rounded-lg bg-white"
              render={
                <Link
                  href={`/opportunities/${opportunity.id}/compliance-review`}
                />
              }
            >
              <ShieldCheckIcon aria-hidden="true" />
              Compliance Review
            </Button>
          </div>
        </div>
      </section>

      <Card className="rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
        <CardHeader className="border-b border-zinc-200">
          <CardTitle>Opportunity Record</CardTitle>
          <CardDescription>
            Placeholder detail workspace for the selected tender. Full record
            editing and persistence will be added later.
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
              value={dateFormatter.format(
                new Date(`${opportunity.deadline}T00:00:00`)
              )}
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
