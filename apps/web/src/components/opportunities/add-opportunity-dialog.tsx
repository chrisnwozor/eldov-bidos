"use client"

import { useEffect, type ReactNode } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { FileTextIcon, SaveIcon } from "lucide-react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { appConfig } from "@/lib/env"
import type {
  CurrencyCode,
  Opportunity,
  OpportunityOwner,
  ProcurementCategory,
  TenderSource,
} from "@/lib/data"
import {
  currencyCodes,
  opportunityOwners,
  procurementCategories,
  tenderSources,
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

const addOpportunitySchema = z
  .object({
    title: z.string().trim().min(6, "Enter a tender title."),
    agency: z.string().trim().min(3, "Enter the procuring agency."),
    reference: z.string().trim().min(3, "Enter a tender reference."),
    category: z.enum(procurementCategories),
    source: z.enum(tenderSources),
    publicationDate: z
      .string()
      .refine(isDateInputValue, "Enter a valid publication date."),
    deadline: z
      .string()
      .refine(isDateInputValue, "Enter a valid submission deadline."),
    estimatedValue: z
      .string()
      .trim()
      .min(1, "Enter the estimated value.")
      .regex(/^\d+(\.\d+)?$/, "Enter a numeric estimated value."),
    currency: z.enum(currencyCodes),
    location: z.string().trim().min(2, "Enter the delivery location."),
    owner: z.enum(opportunityOwners),
    description: z
      .string()
      .trim()
      .min(20, "Add a short procurement description."),
  })
  .superRefine((values, context) => {
    if (
      isDateInputValue(values.publicationDate) &&
      isDateInputValue(values.deadline) &&
      Date.parse(values.deadline) < Date.parse(values.publicationDate)
    ) {
      context.addIssue({
        code: "custom",
        path: ["deadline"],
        message: "Deadline must be on or after the publication date.",
      })
    }
  })

export type AddOpportunityFormValues = z.infer<typeof addOpportunitySchema>

const defaultValues: AddOpportunityFormValues = {
  title: "",
  agency: "",
  reference: "",
  category: "Civil Works",
  source: "BPP Procurement Portal",
  publicationDate: "2026-07-30",
  deadline: "2026-08-14",
  estimatedValue: "",
  currency: "NGN",
  location: "",
  owner: "Amina Okonkwo",
  description: "",
}

function getFormValues(
  opportunity: Opportunity | null | undefined
): AddOpportunityFormValues {
  if (!opportunity) {
    return defaultValues
  }

  return {
    title: opportunity.title,
    agency: opportunity.agency,
    reference: opportunity.reference,
    category: opportunity.category,
    source: opportunity.source,
    publicationDate: opportunity.publicationDate,
    deadline: opportunity.deadline ?? opportunity.publicationDate,
    estimatedValue: opportunity.estimatedValue.toString(),
    currency: opportunity.currency,
    location: opportunity.location,
    owner: opportunity.owner,
    description: opportunity.description,
  }
}

export function AddOpportunityDialog({
  open,
  onOpenChange,
  onSave,
  opportunity = null,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (values: AddOpportunityFormValues) => void
  /** When set, the dialog edits this record instead of adding a new one. */
  opportunity?: Opportunity | null
}) {
  const isEditing = opportunity !== null
  const dataSourceLabel =
    appConfig.dataSource === "api"
      ? "the shared database"
      : "the browser demo store"
  const {
    register,
    reset,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AddOpportunityFormValues>({
    resolver: zodResolver(addOpportunitySchema),
    defaultValues,
  })

  useEffect(() => {
    reset(open ? getFormValues(opportunity) : defaultValues)
  }, [open, opportunity, reset])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={handleSubmit((values) => {
            onSave(values)
            reset(defaultValues)
            onOpenChange(false)
          })}
        >
          <DialogHeader className="pr-12">
            <DialogTitle>
              {isEditing ? "Edit Opportunity" : "Add Opportunity"}
            </DialogTitle>
            <DialogDescription>
              {isEditing
                ? "Update the tender record, timeline, value and accountable owner."
                : "Capture the tender record, timeline, value and accountable owner."}
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="space-y-5">
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm leading-6 text-zinc-600">
              {isEditing
                ? `Changes are saved to ${dataSourceLabel} through the existing data layer.`
                : `New opportunities are saved to ${dataSourceLabel} through the existing data layer.`}
            </div>

            <FormSection
              title="Tender Details"
              description="Core identifiers used during intake and qualification."
            >
              <FormField
                id="tender-title"
                label="Tender title"
                error={errors.title?.message}
                className="md:col-span-2"
              >
                <Input
                  id="tender-title"
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby={
                    errors.title ? "tender-title-error" : undefined
                  }
                  placeholder="Construction of solar-powered boreholes"
                  {...register("title")}
                />
              </FormField>

              <FormField
                id="procuring-agency"
                label="Procuring agency"
                error={errors.agency?.message}
              >
                <Input
                  id="procuring-agency"
                  aria-invalid={Boolean(errors.agency)}
                  aria-describedby={
                    errors.agency ? "procuring-agency-error" : undefined
                  }
                  placeholder="Federal Ministry of Water Resources"
                  {...register("agency")}
                />
              </FormField>

              <FormField
                id="tender-reference"
                label="Tender reference"
                error={errors.reference?.message}
              >
                <Input
                  id="tender-reference"
                  aria-invalid={Boolean(errors.reference)}
                  aria-describedby={
                    errors.reference ? "tender-reference-error" : undefined
                  }
                  placeholder="FMWR/WASH/2026/018"
                  {...register("reference")}
                />
              </FormField>

              <FormField
                id="procurement-category"
                label="Procurement category"
                error={errors.category?.message}
              >
                <Select
                  id="procurement-category"
                  aria-invalid={Boolean(errors.category)}
                  aria-describedby={
                    errors.category ? "procurement-category-error" : undefined
                  }
                  {...register("category")}
                >
                  {procurementCategories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                id="tender-source"
                label="Source"
                error={errors.source?.message}
              >
                <Select
                  id="tender-source"
                  aria-invalid={Boolean(errors.source)}
                  aria-describedby={
                    errors.source ? "tender-source-error" : undefined
                  }
                  {...register("source")}
                >
                  {tenderSources.map((source) => (
                    <option key={source} value={source}>
                      {source}
                    </option>
                  ))}
                </Select>
              </FormField>
            </FormSection>

            <FormSection
              title="Timeline And Value"
              description="Dates, commercial estimate and delivery context."
            >
              <FormField
                id="publication-date"
                label="Publication date"
                error={errors.publicationDate?.message}
              >
                <Input
                  id="publication-date"
                  type="date"
                  aria-invalid={Boolean(errors.publicationDate)}
                  aria-describedby={
                    errors.publicationDate
                      ? "publication-date-error"
                      : undefined
                  }
                  {...register("publicationDate")}
                />
              </FormField>

              <FormField
                id="submission-deadline"
                label="Submission deadline"
                error={errors.deadline?.message}
              >
                <Input
                  id="submission-deadline"
                  type="date"
                  aria-invalid={Boolean(errors.deadline)}
                  aria-describedby={
                    errors.deadline ? "submission-deadline-error" : undefined
                  }
                  {...register("deadline")}
                />
              </FormField>

              <FormField
                id="estimated-value"
                label="Estimated value"
                error={errors.estimatedValue?.message}
              >
                <Input
                  id="estimated-value"
                  inputMode="decimal"
                  aria-invalid={Boolean(errors.estimatedValue)}
                  aria-describedby={
                    errors.estimatedValue ? "estimated-value-error" : undefined
                  }
                  placeholder="1250000000"
                  {...register("estimatedValue")}
                />
              </FormField>

              <FormField
                id="currency"
                label="Currency"
                error={errors.currency?.message}
              >
                <Select
                  id="currency"
                  aria-invalid={Boolean(errors.currency)}
                  aria-describedby={errors.currency ? "currency-error" : undefined}
                  {...register("currency")}
                >
                  {currencyCodes.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                id="location"
                label="Location"
                error={errors.location?.message}
                className="md:col-span-2"
              >
                <Input
                  id="location"
                  aria-invalid={Boolean(errors.location)}
                  aria-describedby={errors.location ? "location-error" : undefined}
                  placeholder="Abuja, Kano, Rivers"
                  {...register("location")}
                />
              </FormField>
            </FormSection>

            <FormSection
              title="Ownership And Summary"
              description="Accountability and working description for the bid team."
            >
              <FormField id="owner" label="Owner" error={errors.owner?.message}>
                <Select
                  id="owner"
                  aria-invalid={Boolean(errors.owner)}
                  aria-describedby={errors.owner ? "owner-error" : undefined}
                  {...register("owner")}
                >
                  {opportunityOwners.map((owner) => (
                    <option key={owner} value={owner}>
                      {owner}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                id="description"
                label="Description"
                error={errors.description?.message}
                className="md:col-span-2"
              >
                <Textarea
                  id="description"
                  aria-invalid={Boolean(errors.description)}
                  aria-describedby={
                    errors.description ? "description-error" : undefined
                  }
                  placeholder="Summarize scope, deliverables and eligibility considerations."
                  {...register("description")}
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
              disabled={isSubmitting}
            >
              <SaveIcon aria-hidden="true" />
              {isEditing ? "Save Changes" : "Save Opportunity"}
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
      <div className="flex min-w-0 items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
        >
          <FileTextIcon className="size-4" />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-zinc-950">{title}</h3>
          <p className="mt-1 text-sm leading-6 text-zinc-500">{description}</p>
        </div>
      </div>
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

export type {
  CurrencyCode,
  OpportunityOwner,
  ProcurementCategory,
  TenderSource,
}
