"use client"

import { useEffect, type ReactNode } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { SaveIcon } from "lucide-react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import type {
  Contract,
  ContractRecord,
  Opportunity,
} from "@/lib/data"
import {
  contractStatuses,
  contractStatusLabels,
  currencyCodes,
  parseMoneyToMinor,
  useOpportunities,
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
import { Textarea } from "@/components/ui/textarea"

function isDateInputValue(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
}

function getDateInputValue(date: Date) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, "0")
  const day = `${date.getDate()}`.padStart(2, "0")

  return `${year}-${month}-${day}`
}

function addDays(date: Date, days: number) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate())

  next.setDate(next.getDate() + days)

  return next
}

/** "1,250,000.50" for a minor-unit value. Display only. */
function formatAmountInput(amountMinor: number) {
  const major = Math.floor(Math.abs(amountMinor) / 100)
  const fraction = `${Math.abs(amountMinor) % 100}`.padStart(2, "0")
  const grouped = `${major}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")

  return `${amountMinor < 0 ? "-" : ""}${grouped}.${fraction}`
}

const contractFormSchema = z
  .object({
    opportunityId: z.string(),
    contractNumber: z
      .string()
      .trim()
      .min(1, "Enter the contract number.")
      .max(200, "Keep the contract number under 200 characters."),
    title: z
      .string()
      .trim()
      .min(3, "Enter the contract title.")
      .max(500, "Keep the title under 500 characters."),
    agency: z
      .string()
      .trim()
      .min(2, "Enter the awarding agency.")
      .max(500, "Keep the agency under 500 characters."),
    value: z
      .string()
      .trim()
      .min(1, "Enter the contract value.")
      .refine(
        (value) => parseMoneyToMinor(value) !== null,
        "Enter an amount like 1,250,000.50."
      ),
    currency: z.enum(currencyCodes),
    startDate: z
      .string()
      .refine(isDateInputValue, "Enter a valid start date."),
    endDate: z.string().refine(isDateInputValue, "Enter a valid end date."),
    status: z.enum(contractStatuses),
    notes: z.string().max(10000, "Keep notes under 10,000 characters."),
  })
  .superRefine((values, context) => {
    if (
      isDateInputValue(values.startDate) &&
      isDateInputValue(values.endDate) &&
      values.endDate < values.startDate
    ) {
      context.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date must be on or after the start date.",
      })
    }
  })

type ContractFormValues = z.infer<typeof contractFormSchema>

function createContractId(title: string) {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40)

  return `contract-${slug || "record"}-${Date.now().toString(36)}`
}

function getDefaultValues(): ContractFormValues {
  const today = new Date()

  return {
    opportunityId: "",
    contractNumber: "",
    title: "",
    agency: "",
    value: "",
    currency: "NGN",
    startDate: getDateInputValue(today),
    endDate: getDateInputValue(addDays(today, 180)),
    status: "active",
    notes: "",
  }
}

function getFormValues(record: ContractRecord): ContractFormValues {
  return {
    opportunityId: record.contract.opportunityId ?? "",
    contractNumber: record.contract.contractNumber,
    title: record.contract.title,
    agency: record.contract.agency,
    value: formatAmountInput(record.contract.valueMinor),
    currency: record.contract.currency,
    startDate: record.contract.startDate,
    endDate: record.contract.endDate,
    status: record.contract.status,
    notes: record.contract.notes,
  }
}

export function ContractDialog({
  open,
  onOpenChange,
  record,
  initialOpportunity,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  record: ContractRecord | null
  initialOpportunity: Opportunity | null
  onSave: (record: ContractRecord) => void
}) {
  const { state: opportunityState } = useOpportunities()
  const isEditing = record !== null
  const {
    register,
    reset,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<ContractFormValues>({
    resolver: zodResolver(contractFormSchema),
    defaultValues: getDefaultValues(),
  })

  useEffect(() => {
    if (!open) {
      return
    }

    if (record) {
      reset(getFormValues(record))
      return
    }

    if (initialOpportunity) {
      reset({
        ...getDefaultValues(),
        opportunityId: initialOpportunity.id,
        agency: initialOpportunity.agency,
        title: initialOpportunity.title,
        contractNumber: `${initialOpportunity.reference}-C`,
        currency: initialOpportunity.currency,
        value:
          initialOpportunity.estimatedValue > 0
            ? formatAmountInput(
                Math.round(initialOpportunity.estimatedValue * 100)
              )
            : "",
      })
      return
    }

    reset(getDefaultValues())
  }, [initialOpportunity, open, record, reset])

  function handleSave(values: ContractFormValues) {
    const valueMinor = parseMoneyToMinor(values.value)

    if (valueMinor === null) {
      return
    }

    const contract: Contract = {
      id: record?.contract.id ?? createContractId(values.title),
      opportunityId: values.opportunityId || null,
      agency: values.agency.trim(),
      contractNumber: values.contractNumber.trim(),
      title: values.title.trim(),
      valueMinor,
      currency: values.currency,
      startDate: values.startDate,
      endDate: values.endDate,
      status: values.status,
      notes: values.notes.trim(),
    }

    onSave({ contract, milestones: record?.milestones ?? [] })
    onOpenChange(false)
  }

  function handleOpportunityChange(opportunityId: string) {
    setValue("opportunityId", opportunityId)

    if (!opportunityId) {
      return
    }

    const opportunity = opportunityState.opportunities.find(
      (item) => item.id === opportunityId
    )

    if (!opportunity) {
      return
    }

    setValue("agency", opportunity.agency)
    setValue("title", opportunity.title)
    setValue("contractNumber", `${opportunity.reference}-C`)
    setValue("currency", opportunity.currency)

    if (opportunity.estimatedValue > 0) {
      setValue(
        "value",
        formatAmountInput(Math.round(opportunity.estimatedValue * 100))
      )
    }
  }

  const linkedOpportunityMissing =
    record?.contract.opportunityId &&
    !opportunityState.opportunities.some(
      (opportunity) => opportunity.id === record.contract.opportunityId
    )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={handleSubmit(handleSave)}
        >
          <DialogHeader className="pr-12">
            <DialogTitle>
              {isEditing ? "Edit Contract" : "Add Contract"}
            </DialogTitle>
            <DialogDescription>
              {isEditing
                ? "Update the award record, value, timeline and status."
                : "Record an awarded contract. Link it to the opportunity that produced it when available."}
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="space-y-5">
            <FormSection
              title="Award Details"
              description="Contract identity and the agency that awarded it."
            >
              <FormField
                id="contract-opportunity"
                label="Linked opportunity"
                error={errors.opportunityId?.message}
                className="md:col-span-2"
              >
                <Select
                  id="contract-opportunity"
                  {...register("opportunityId", {
                    onChange: (event) =>
                      handleOpportunityChange(
                        (event.target as HTMLSelectElement).value
                      ),
                  })}
                >
                  <option value="">No linked opportunity</option>
                  {opportunityState.opportunities.map((opportunity) => (
                    <option key={opportunity.id} value={opportunity.id}>
                      {opportunity.title} ({opportunity.reference})
                    </option>
                  ))}
                  {linkedOpportunityMissing && record?.contract.opportunityId ? (
                    <option value={record.contract.opportunityId}>
                      Linked opportunity unavailable
                    </option>
                  ) : null}
                </Select>
              </FormField>

              <FormField
                id="contract-number"
                label="Contract number"
                error={errors.contractNumber?.message}
              >
                <Input
                  id="contract-number"
                  aria-invalid={Boolean(errors.contractNumber)}
                  placeholder="FME/EDTECH/2026/041-C"
                  {...register("contractNumber")}
                />
              </FormField>

              <FormField
                id="contract-agency"
                label="Agency"
                error={errors.agency?.message}
              >
                <Input
                  id="contract-agency"
                  aria-invalid={Boolean(errors.agency)}
                  placeholder="Federal Ministry of Education"
                  {...register("agency")}
                />
              </FormField>

              <FormField
                id="contract-title"
                label="Title"
                error={errors.title?.message}
                className="md:col-span-2"
              >
                <Input
                  id="contract-title"
                  aria-invalid={Boolean(errors.title)}
                  placeholder="Supply and installation of smart classroom kits"
                  {...register("title")}
                />
              </FormField>
            </FormSection>

            <FormSection
              title="Value And Timeline"
              description="The amount is stored in kobo, so totals never drift."
            >
              <FormField
                id="contract-value"
                label="Contract value"
                error={errors.value?.message}
              >
                <Input
                  id="contract-value"
                  inputMode="decimal"
                  aria-invalid={Boolean(errors.value)}
                  placeholder="1,615,000,000.00"
                  {...register("value")}
                />
              </FormField>

              <FormField
                id="contract-currency"
                label="Currency"
                error={errors.currency?.message}
              >
                <Select id="contract-currency" {...register("currency")}>
                  {currencyCodes.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                id="contract-start-date"
                label="Start date"
                error={errors.startDate?.message}
              >
                <Input
                  id="contract-start-date"
                  type="date"
                  aria-invalid={Boolean(errors.startDate)}
                  {...register("startDate")}
                />
              </FormField>

              <FormField
                id="contract-end-date"
                label="End date"
                error={errors.endDate?.message}
              >
                <Input
                  id="contract-end-date"
                  type="date"
                  aria-invalid={Boolean(errors.endDate)}
                  {...register("endDate")}
                />
              </FormField>

              <FormField
                id="contract-status"
                label="Status"
                error={errors.status?.message}
              >
                <Select id="contract-status" {...register("status")}>
                  {contractStatuses.map((status) => (
                    <option key={status} value={status}>
                      {contractStatusLabels[status]}
                    </option>
                  ))}
                </Select>
              </FormField>
            </FormSection>

            <FormSection
              title="Notes"
              description="Delivery context, obligations or open risks."
            >
              <FormField
                id="contract-notes"
                label="Notes"
                error={errors.notes?.message}
                className="md:col-span-2"
              >
                <Textarea
                  id="contract-notes"
                  placeholder="Delivery phases, retention terms or handover notes."
                  {...register("notes")}
                />
              </FormField>
            </FormSection>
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
              {isEditing ? "Save Changes" : "Save Contract"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function FormSection({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section className="min-w-0 rounded-lg border border-zinc-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-zinc-950">{title}</h3>
      <p className="mt-1 text-sm leading-6 text-zinc-500">{description}</p>
      <div className="mt-4 grid min-w-0 gap-3 md:grid-cols-2">{children}</div>
    </section>
  )
}

function FormField({
  id,
  label,
  error,
  className,
  children,
}: {
  id: string
  label: string
  error?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={className}>
      <Label htmlFor={id} className="mb-1.5 text-xs font-medium text-zinc-600">
        {label}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  )
}

