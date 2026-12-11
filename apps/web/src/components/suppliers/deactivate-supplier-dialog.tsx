"use client"

import { useState } from "react"
import { UserRoundXIcon } from "lucide-react"

import type { Supplier } from "@/lib/data"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

/**
 * Confirmation before a supplier is deactivated. Suppliers are never deleted,
 * so the dialog explains that the record and its links stay in place.
 */
export function DeactivateSupplierDialog({
  supplier,
  onOpenChange,
  onConfirm,
}: {
  supplier: Supplier | null
  onOpenChange: (open: boolean) => void
  onConfirm: (supplier: Supplier) => void | Promise<void>
}) {
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleConfirm() {
    if (!supplier || isSubmitting) {
      return
    }

    setIsSubmitting(true)

    try {
      await onConfirm(supplier)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={supplier !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader className="pr-12">
          <DialogTitle>Deactivate supplier</DialogTitle>
          <DialogDescription>
            {supplier
              ? `${supplier.name} will stay in the register with its opportunity links, but it cannot be linked to new bids.`
              : "The supplier will stay in the register and cannot be linked to new bids."}
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
          <div className="flex min-w-0 items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-sm leading-6 text-amber-900">
            <UserRoundXIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            <p>
              You can edit the supplier later and set the status back to active.
              No data is deleted.
            </p>
          </div>
        </DialogBody>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            className="rounded-lg bg-white"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Keep active
          </Button>
          <Button
            type="button"
            className="rounded-lg bg-red-700 hover:bg-red-800"
            onClick={() => void handleConfirm()}
            disabled={isSubmitting || supplier === null}
          >
            <UserRoundXIcon aria-hidden="true" />
            Deactivate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
