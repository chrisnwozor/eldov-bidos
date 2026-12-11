"use client"

import Link from "next/link"
import { useState } from "react"
import { Building2Icon, Link2Icon, UnlinkIcon } from "lucide-react"

import { useSuppliers } from "@/lib/data"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"

const statusStyles = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  inactive: "border-zinc-200 bg-zinc-100 text-zinc-600",
} as const

/**
 * Link suppliers to one opportunity. The join is stored through the
 * supplier repository, so it works in local and API data modes.
 */
export function OpportunitySuppliersPanel({
  opportunityId,
}: {
  opportunityId: string
}) {
  const {
    state,
    isHydrated,
    linkSupplierToOpportunity,
    unlinkSupplierFromOpportunity,
  } = useSuppliers()
  const [selectedSupplierId, setSelectedSupplierId] = useState("")
  const [actionError, setActionError] = useState<string | null>(null)

  const linkedSuppliers = state.suppliers.filter((supplier) =>
    supplier.opportunityIds.includes(opportunityId)
  )
  const availableSuppliers = state.suppliers.filter(
    (supplier) =>
      supplier.status === "active" &&
      !supplier.opportunityIds.includes(opportunityId)
  )

  async function handleLink() {
    if (!selectedSupplierId) {
      return
    }

    setActionError(null)

    try {
      await linkSupplierToOpportunity(opportunityId, selectedSupplierId)
      setSelectedSupplierId("")
    } catch {
      setActionError("Could not link the supplier. Try again.")
    }
  }

  async function handleUnlink(supplierId: string) {
    setActionError(null)

    try {
      await unlinkSupplierFromOpportunity(opportunityId, supplierId)
    } catch {
      setActionError("Could not unlink the supplier. Try again.")
    }
  }

  return (
    <Card className="rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
      <CardHeader className="border-b border-zinc-200">
        <CardTitle>Suppliers</CardTitle>
        <CardDescription>
          Link the vendors and partners who support this bid.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        {!isHydrated ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        ) : (
          <div className="flex min-w-0 flex-col gap-4">
            <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="link-supplier-select"
                  className="mb-1.5 block text-xs font-medium text-zinc-600"
                >
                  Link a supplier
                </label>
                <Select
                  id="link-supplier-select"
                  value={selectedSupplierId}
                  onChange={(event) =>
                    setSelectedSupplierId(event.target.value)
                  }
                  className="h-9"
                  disabled={availableSuppliers.length === 0}
                >
                  <option value="">
                    {availableSuppliers.length === 0
                      ? "No active suppliers left to link"
                      : "Select an active supplier"}
                  </option>
                  {availableSuppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.name}
                    </option>
                  ))}
                </Select>
              </div>
              <Button
                type="button"
                className="w-full rounded-lg bg-slate-950 hover:bg-slate-800 sm:w-auto"
                onClick={() => void handleLink()}
                disabled={!selectedSupplierId}
              >
                <Link2Icon aria-hidden="true" />
                Link supplier
              </Button>
            </div>

            {actionError ? (
              <p role="alert" className="text-sm font-medium text-red-700">
                {actionError}
              </p>
            ) : null}

            {linkedSuppliers.length === 0 ? (
              <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-4 py-6 text-center">
                <Building2Icon
                  aria-hidden="true"
                  className="mx-auto size-5 text-zinc-400"
                />
                <p className="mt-2 text-sm font-medium text-zinc-900">
                  No suppliers linked
                </p>
                <p className="mt-1 text-xs leading-5 text-zinc-500">
                  Add a supplier from the{" "}
                  <Link
                    href="/suppliers"
                    className="font-medium text-slate-900 underline"
                  >
                    Suppliers page
                  </Link>{" "}
                  and link it here.
                </p>
              </div>
            ) : (
              <ul className="flex min-w-0 flex-col gap-2">
                {linkedSuppliers.map((supplier) => (
                  <li
                    key={supplier.id}
                    className="flex min-w-0 flex-col gap-2 rounded-lg border border-zinc-200 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/suppliers/${supplier.id}`}
                        className="block truncate text-sm font-medium text-zinc-950 hover:underline"
                      >
                        {supplier.name}
                      </Link>
                      <p className="mt-0.5 truncate text-xs text-zinc-500">
                        {supplier.category}
                        {supplier.contactPerson
                          ? ` · ${supplier.contactPerson}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge
                        variant="outline"
                        className={
                          statusStyles[supplier.status]
                        }
                      >
                        {supplier.status === "active" ? "Active" : "Inactive"}
                      </Badge>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-lg bg-white"
                        onClick={() => void handleUnlink(supplier.id)}
                      >
                        <UnlinkIcon aria-hidden="true" />
                        Unlink
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
