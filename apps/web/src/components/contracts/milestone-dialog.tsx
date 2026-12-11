"use client"

import { useEffect } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { SaveIcon } from "lucide-react"
import { useForm, useWatch } from "react-hook-form"
import { z } from "zod"

import type { ContractMilestone } from "@/lib/data"
import {
  contractMilestoneStatuses,
  milestoneStatusLabels,
  parseMoneyToMinor,
} from "@/lib/data"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"

function isDateInputValue(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
}

function getDateInputValue(date: Date) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, "0")
  const day = `${date.getDate()}`.padStart(2, "0")

  return `${year}-${month}-${day}`
}

function formatAmountInput(amountMinor: number) {
  const major = Math.floor(Math.abs(amountMinor) / 100)
  const fraction = `${Math.abs(amountMinor) % 100}`.padStart(2, "0")
  const grouped = `${major}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")

  return `${amountMinor < 0 ? "-" : ""}${grouped}.${fraction}`
}

const milestoneFormSchema = z
  .object({
    description: z
      .string()
      .trim()
      .min(2, "Enter the milestone description.")
      .max(500, "Keep the description under 500 characters."),
    dueDate: z.string().refine(isDateInputValue, "Enter a valid due date."),
    amount: z
      .string()
      .trim()
      .min(1, "Enter the milestone amount.")
      .refine(
        (value) => parseMoneyToMinor(value) !== null,
        "Enter an amount like 1,250,000.50."
      ),
    status: z.enum(contractMilestoneStatuses),
    paidDate: z.string(),
  })
  .superRefine((values, context) => {
    if (values.status === "paid" && !isDateInputValue(values.paidDate)) {
      context.addIssue({
        code: "custom",
        path: ["paidDate"],
        message: "Enter the date the milestone was paid.",
      })
    }

    if (values.paidDate && !isDateInputValue(values.paidDate)) {
      context.addIssue({
        code: "custom",
        path: ["paidDate"],
        message: "Enter a valid paid date.",
      })
    }
  })

type MilestoneFormValues = z.infer<typeof milestoneFormSchema>

function createMilestoneId() {
  return `contract-milestone-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`
}

function getFormValues(
  milestone: ContractMilestone | null
): MilestoneFormValues {
  return {
    description: milestone?.description ?? "",
    dueDate: milestone?.dueDate ?? getDateInputValue(new Date()),
    amount: milestone ? formatAmountInput(milestone.amountMinor) : "",
    status: milestone?.status ?? "pending",
    paidDate: milestone?.paidDate ?? "",
  }
}

export function MilestoneDialog({
  open,
  onOpenChange,
  contractId,
  milestone,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  contractId: string
  milestone: ContractMilestone | null
  onSave: (milestone: ContractMilestone) => void
}) {
  const isEditing = milestone !== null
  const {
    control,
    register,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<MilestoneFormValues>({
    resolver: zodResolver(milestoneFormSchema),
    defaultValues: getFormValues(null),
  })
  const status = useWatch({ control, name: "status" })

  useEffect(() => {
    reset(getFormValues(milestone))
  }, [milestone, open, reset])

  function handleSave(values: MilestoneFormValues) {
    const amountMinor = parseMoneyToMinor(values.amount)

    if (amountMinor === null) {
      return
    }

    onSave({
      id: milestone?.id ?? createMilestoneId(),
      contractId,
      description: values.description.trim(),
      dueDate: values.dueDate,
      amountMinor,
      status: values.status,
      paidDate: values.status === "paid" ? values.paidDate : null,
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={handleSubmit(handleSave)}
        >
          <DialogHeader className="pr-12">
            <DialogTitle>
              {isEditing ? "Edit Milestone" : "Add Milestone"}
            </DialogTitle>
            <DialogDescription>
              Payments are tracked in kobo so paid and outstanding totals stay
              exact.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="space-y-3">
            <div>
              <Label
                htmlFor="milestone-description"
                className="mb-1.5 text-xs font-medium text-zinc-600"
              >
                Description
              </Label>
              <Input
                id="milestone-description"
                aria-invalid={Boolean(errors.description)}
                placeholder="Mobilisation and site readiness"
                {...register("description")}
              />
              {errors.description ? (
                <p className="mt-1.5 text-xs font-medium text-red-700">
                  {errors.description.message}
                </p>
              ) : null}
            </div>

            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              <div>
                <Label
                  htmlFor="milestone-due-date"
                  className="mb-1.5 text-xs font-medium text-zinc-600"
                >
                  Due date
                </Label>
                <Input
                  id="milestone-due-date"
                  type="date"
                  aria-invalid={Boolean(errors.dueDate)}
                  {...register("dueDate")}
                />
                {errors.dueDate ? (
                  <p className="mt-1.5 text-xs font-medium text-red-700">
                    {errors.dueDate.message}
                  </p>
                ) : null}
              </div>

              <div>
                <Label
                  htmlFor="milestone-amount"
                  className="mb-1.5 text-xs font-medium text-zinc-600"
                >
                  Amount
                </Label>
                <Input
                  id="milestone-amount"
                  inputMode="decimal"
                  aria-invalid={Boolean(errors.amount)}
                  placeholder="646,000,000.00"
                  {...register("amount")}
                />
                {errors.amount ? (
                  <p className="mt-1.5 text-xs font-medium text-red-700">
                    {errors.amount.message}
                  </p>
                ) : null}
              </div>

              <div>
                <Label
                  htmlFor="milestone-status"
                  className="mb-1.5 text-xs font-medium text-zinc-600"
                >
                  Status
                </Label>
                <Select id="milestone-status" {...register("status")}>
                  {contractMilestoneStatuses.map((option) => (
                    <option key={option} value={option}>
                      {milestoneStatusLabels[option]}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <Label
                  htmlFor="milestone-paid-date"
                  className="mb-1.5 text-xs font-medium text-zinc-600"
                >
                  Paid date
                </Label>
                <Input
                  id="milestone-paid-date"
                  type="date"
                  disabled={status !== "paid"}
                  aria-invalid={Boolean(errors.paidDate)}
                  {...register("paidDate")}
                />
                {errors.paidDate ? (
                  <p className="mt-1.5 text-xs font-medium text-red-700">
                    {errors.paidDate.message}
                  </p>
                ) : null}
              </div>
            </div>
          </DialogBody>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-lg bg-white"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="rounded-lg bg-slate-950 hover:bg-slate-800"
            >
              <SaveIcon aria-hidden="true" />
              {isEditing ? "Save Milestone" : "Add Milestone"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
