"use client"

import Link from "next/link"
import { useState } from "react"
import {
  ArrowLeftIcon,
  BriefcaseBusinessIcon,
  Building2Icon,
  MailIcon,
  MapPinIcon,
  PencilIcon,
  PhoneIcon,
  StarIcon,
  UserRoundIcon,
  UserRoundXIcon,
} from "lucide-react"

import type { Supplier, SupplierInput } from "@/lib/data"
import {
  getSupplierRatingLabel,
  useOpportunities,
  useSuppliers,
} from "@/lib/data"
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
import { cn } from "@/lib/utils"
import { stageStyles } from "@/components/opportunities/opportunity-utils"
import { DeactivateSupplierDialog } from "@/components/suppliers/deactivate-supplier-dialog"
import { SupplierDialog } from "@/components/suppliers/supplier-dialog"

const statusStyles: Record<Supplier["status"], string> = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  inactive: "border-zinc-200 bg-zinc-100 text-zinc-600",
}

export function SupplierDetailClient({ supplierId }: { supplierId: string }) {
  const { state, isHydrated, updateSupplier, deactivateSupplier } =
    useSuppliers()
  const { state: opportunityState } = useOpportunities()
  const supplier =
    state.suppliers.find((item) => item.id === supplierId) ?? null
  const [isEditing, setIsEditing] = useState(false)
  const [isConfirmingDeactivate, setIsConfirmingDeactivate] = useState(false)

  function handleSaveSupplier(values: SupplierInput) {
    if (!supplier) {
      return
    }

    void updateSupplier(supplier.id, values)
    setIsEditing(false)
  }

  async function handleDeactivate(current: Supplier) {
    await deactivateSupplier(current.id)
    setIsConfirmingDeactivate(false)
  }

  if (!isHydrated) {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-72 w-full rounded-lg" />
      </div>
    )
  }

  if (!supplier) {
    return (
      <section className="rounded-lg border border-zinc-200 bg-white p-6 shadow-xs">
        <p className="text-xs font-semibold uppercase text-amber-700">
          Supplier record
        </p>
        <h1 className="mt-1 text-xl font-semibold text-zinc-950">
          Supplier not found
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">
          This supplier is not in the active register. It may have been removed
          from this browser&apos;s demo store.
        </p>
        <Button
          variant="outline"
          nativeButton={false}
          className="mt-4 rounded-lg bg-white"
          render={<Link href="/suppliers" />}
        >
          <ArrowLeftIcon aria-hidden="true" />
          Return to Suppliers
        </Button>
      </section>
    )
  }

  const linkedOpportunities = opportunityState.opportunities.filter(
    (opportunity) => supplier.opportunityIds.includes(opportunity.id)
  )

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-col gap-4 border-b border-zinc-200 pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-3xl">
          <Button
            variant="ghost"
            className="-ml-2 mb-2 rounded-lg text-zinc-600"
            nativeButton={false}
            render={<Link href="/suppliers" />}
          >
            <ArrowLeftIcon aria-hidden="true" />
            Suppliers
          </Button>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h1 className="min-w-0 text-2xl font-semibold tracking-normal text-zinc-950 sm:text-[1.9rem]">
              {supplier.name}
            </h1>
            <Badge
              variant="outline"
              className={cn("rounded-md font-medium", statusStyles[supplier.status])}
            >
              {supplier.status === "active" ? "Active" : "Inactive"}
            </Badge>
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">
            {supplier.category} supplier ·{" "}
            {supplier.registrationNumber || "No registration number"}
          </p>
        </div>
        <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:flex-row">
          <Button
            className="w-full rounded-lg bg-slate-950 hover:bg-slate-800 sm:w-auto"
            onClick={() => setIsEditing(true)}
          >
            <PencilIcon aria-hidden="true" />
            Edit Supplier
          </Button>
          <Button
            variant="outline"
            className="w-full rounded-lg bg-white text-red-700 hover:text-red-800 sm:w-auto"
            onClick={() => setIsConfirmingDeactivate(true)}
            disabled={supplier.status !== "active"}
          >
            <UserRoundXIcon aria-hidden="true" />
            Deactivate
          </Button>
        </div>
      </section>

      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
          <CardHeader className="border-b border-zinc-200">
            <CardTitle>Supplier Details</CardTitle>
            <CardDescription>
              Company identity, contact information and working notes.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <dl className="grid min-w-0 gap-4 sm:grid-cols-2">
              <DetailItem label="Name" value={supplier.name} />
              <DetailItem label="Category" value={supplier.category} />
              <DetailItem
                label="CAC or registration number"
                value={supplier.registrationNumber || "Not set"}
              />
              <div className="min-w-0">
                <dt className="text-xs font-semibold uppercase text-zinc-500">
                  Rating
                </dt>
                <dd className="mt-1 flex min-w-0 items-center gap-1.5 text-sm font-medium text-zinc-800">
                  <StarIcon
                    aria-hidden="true"
                    className={cn(
                      "size-4 shrink-0",
                      supplier.rating === null
                        ? "text-zinc-300"
                        : "text-amber-500"
                    )}
                  />
                  {getSupplierRatingLabel(supplier.rating)}
                </dd>
              </div>
              <DetailItem
                label="Contact person"
                value={supplier.contactPerson || "Not set"}
                icon={<UserRoundIcon className="size-3.5" />}
              />
              <DetailItem
                label="Phone"
                value={supplier.phone || "Not set"}
                icon={<PhoneIcon className="size-3.5" />}
              />
              <DetailItem
                label="Email"
                value={supplier.email || "Not set"}
                icon={<MailIcon className="size-3.5" />}
                className="sm:col-span-2"
              />
              <DetailItem
                label="Address"
                value={supplier.address || "Not set"}
                icon={<MapPinIcon className="size-3.5" />}
                className="sm:col-span-2"
              />
              <div className="min-w-0 sm:col-span-2">
                <dt className="text-xs font-semibold uppercase text-zinc-500">
                  Notes
                </dt>
                <dd className="mt-1 whitespace-pre-line text-sm leading-6 text-zinc-700">
                  {supplier.notes || "No notes yet."}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
          <CardHeader className="border-b border-zinc-200">
            <CardTitle>Linked Opportunities</CardTitle>
            <CardDescription>
              Bids that use this supplier. Link or unlink suppliers from the
              opportunity record.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            {linkedOpportunities.length === 0 ? (
              <div className="flex min-w-0 flex-col items-center rounded-lg border border-dashed border-zinc-200 px-4 py-8 text-center">
                <BriefcaseBusinessIcon
                  aria-hidden="true"
                  className="size-6 text-zinc-300"
                />
                <p className="mt-2 text-sm font-medium text-zinc-950">
                  No linked opportunities
                </p>
                <p className="mt-1 max-w-xs text-xs leading-5 text-zinc-500">
                  Open an opportunity record to link this supplier to a bid.
                </p>
              </div>
            ) : (
              <ul className="flex min-w-0 flex-col gap-2">
                {linkedOpportunities.map((opportunity) => (
                  <li key={opportunity.id} className="min-w-0">
                    <Link
                      href={`/opportunities/${opportunity.id}`}
                      className="block min-w-0 rounded-lg border border-zinc-200 px-3 py-2.5 transition-colors hover:border-amber-300 hover:bg-amber-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
                    >
                      <div className="flex min-w-0 items-start justify-between gap-2">
                        <span className="min-w-0 text-sm font-medium text-zinc-950">
                          {opportunity.title}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn(
                            "shrink-0 rounded-md font-medium",
                            stageStyles[opportunity.stage]
                          )}
                        >
                          {opportunity.stage}
                        </Badge>
                      </div>
                      <p className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-zinc-500">
                        <Building2Icon
                          aria-hidden="true"
                          className="size-3.5 shrink-0"
                        />
                        <span className="truncate">{opportunity.agency}</span>
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <SupplierDialog
        open={isEditing}
        onOpenChange={setIsEditing}
        onSave={handleSaveSupplier}
        supplier={supplier}
      />

      <DeactivateSupplierDialog
        supplier={isConfirmingDeactivate ? supplier : null}
        onOpenChange={(open) => {
          if (!open) {
            setIsConfirmingDeactivate(false)
          }
        }}
        onConfirm={handleDeactivate}
      />
    </div>
  )
}

function DetailItem({
  label,
  value,
  icon,
  className,
}: {
  label: string
  value: string
  icon?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-xs font-semibold uppercase text-zinc-500">{label}</dt>
      <dd className="mt-1 flex min-w-0 items-center gap-1.5 text-sm font-medium text-zinc-800">
        {icon ? (
          <span aria-hidden="true" className="shrink-0 text-zinc-400">
            {icon}
          </span>
        ) : null}
        <span className="truncate">{value}</span>
      </dd>
    </div>
  )
}
