"use client"

import Link from "next/link"
import type { ComponentProps, ReactNode } from "react"
import { useEffect, useMemo, useRef, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  useFieldArray,
  useForm,
  useWatch,
  type UseFormRegisterReturn,
} from "react-hook-form"
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CheckCircle2Icon,
  ClipboardCheckIcon,
  FileCheck2Icon,
  PlusIcon,
  SaveIcon,
  ShieldCheckIcon,
  Trash2Icon,
} from "lucide-react"
import { z } from "zod"

import {
  currencyCodes,
  procurementCategories,
  selectIntakeReview,
  tenderSources,
  useOpportunities,
  type TenderIntakeReview,
  type TenderIntakeReviewDraftValues,
} from "@/lib/data"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { stageStyles } from "@/components/opportunities/opportunity-utils"
import { OpportunityWorkflowNav } from "@/components/opportunities/opportunity-workflow-nav"
import { DocumentPreviewPanel } from "@/components/opportunities/intake-review/document-preview-panel"

const requiredMessage = "This field is required for intake completion."

const textField = z.string().trim().min(1, requiredMessage)

const lotSchema = z.object({
  id: z.string(),
  lotNumber: textField,
  projectTitle: textField,
  location: textField,
})

const eligibilityRequirementSchema = z.object({
  id: z.string(),
  label: textField,
  mandatory: z.boolean(),
  notes: z.string(),
})

const intakeReviewSchema = z
  .object({
    tenderTitle: textField,
    procuringAgency: textField,
    tenderReference: textField,
    procurementType: textField,
    source: textField,
    publicationDate: textField,
    collectionDeadline: textField,
    submissionDeadline: textField,
    bidOpeningDate: textField,
    category: textField,
    description: textField,
    projectLocation: textField,
    estimatedValue: textField,
    currency: z.enum(currencyCodes),
    lots: z.array(lotSchema).min(1, "Add at least one project lot."),
    tenderDocumentFee: textField,
    bidSecurityRequired: z.boolean(),
    bidSecurityAmountOrPercentage: z.string(),
    submissionMethod: textField,
    submissionAddress: textField,
    numberOfEnvelopes: textField,
    numberOfHardCopies: textField,
    softCopyRequired: z.boolean(),
    packagingNotes: textField,
    eligibilityRequirements: z
      .array(eligibilityRequirementSchema)
      .min(1, "Add at least one eligibility requirement."),
  })
  .superRefine((values, context) => {
    if (
      values.bidSecurityRequired &&
      values.bidSecurityAmountOrPercentage.trim().length === 0
    ) {
      context.addIssue({
        code: "custom",
        path: ["bidSecurityAmountOrPercentage"],
        message:
          "Enter the bid security amount or percentage when security is required.",
      })
    }
  })

type IntakeReviewFormValues = z.infer<typeof intakeReviewSchema>

type CompletionValues = Partial<
  Omit<IntakeReviewFormValues, "lots" | "eligibilityRequirements">
> & {
  lots?: Partial<IntakeReviewFormValues["lots"][number]>[]
  eligibilityRequirements?: Partial<
    IntakeReviewFormValues["eligibilityRequirements"][number]
  >[]
}

type ToastState = {
  tone: "success" | "error"
  message: string
}

function createTemporaryId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`
}

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)
}

function getDefaultValues(review: TenderIntakeReview): IntakeReviewFormValues {
  return {
    tenderTitle: review.tenderIdentity.tenderTitle,
    procuringAgency: review.tenderIdentity.procuringAgency,
    tenderReference: review.tenderIdentity.tenderReference,
    procurementType: review.tenderIdentity.procurementType,
    source: review.tenderIdentity.source,
    publicationDate: review.importantDates.publicationDate,
    collectionDeadline: review.importantDates.collectionDeadline,
    submissionDeadline: review.importantDates.submissionDeadline,
    bidOpeningDate: review.importantDates.bidOpeningDate,
    category: review.projectInformation.category,
    description: review.projectInformation.description,
    projectLocation: review.projectInformation.projectLocation,
    estimatedValue: review.projectInformation.estimatedValue,
    currency: review.projectInformation.currency,
    lots: review.lots.map((lot) => ({ ...lot })),
    tenderDocumentFee: review.tenderCostsAndSecurity.tenderDocumentFee,
    bidSecurityRequired: review.tenderCostsAndSecurity.bidSecurityRequired,
    bidSecurityAmountOrPercentage:
      review.tenderCostsAndSecurity.bidSecurityAmountOrPercentage,
    submissionMethod: review.submissionInstructions.submissionMethod,
    submissionAddress: review.submissionInstructions.submissionAddress,
    numberOfEnvelopes: review.submissionInstructions.numberOfEnvelopes,
    numberOfHardCopies: review.submissionInstructions.numberOfHardCopies,
    softCopyRequired: review.submissionInstructions.softCopyRequired,
    packagingNotes: review.submissionInstructions.packagingNotes,
    eligibilityRequirements: review.eligibilityRequirements.map(
      (requirement) => ({ ...requirement })
    ),
  }
}

function hasValue(value: unknown) {
  return typeof value === "string" && value.trim().length > 0
}

function calculateCompletion(values: CompletionValues) {
  const requiredTextValues = [
    values.tenderTitle,
    values.procuringAgency,
    values.tenderReference,
    values.procurementType,
    values.source,
    values.publicationDate,
    values.collectionDeadline,
    values.submissionDeadline,
    values.bidOpeningDate,
    values.category,
    values.description,
    values.projectLocation,
    values.estimatedValue,
    values.currency,
    values.tenderDocumentFee,
    values.submissionMethod,
    values.submissionAddress,
    values.numberOfEnvelopes,
    values.numberOfHardCopies,
    values.packagingNotes,
  ]

  let completed = requiredTextValues.filter(hasValue).length
  let total = requiredTextValues.length

  if (values.bidSecurityRequired) {
    total += 1
    if (hasValue(values.bidSecurityAmountOrPercentage)) {
      completed += 1
    }
  }

  const lots = values.lots ?? []
  total += Math.max(lots.length, 1) * 3
  completed += lots.reduce((lotCount, lot) => {
    return (
      lotCount +
      [lot.lotNumber, lot.projectTitle, lot.location].filter(hasValue).length
    )
  }, 0)

  const requirements = values.eligibilityRequirements ?? []
  total += Math.max(requirements.length, 1)
  completed += requirements.filter((requirement) =>
    hasValue(requirement.label)
  ).length

  return Math.round((completed / total) * 100)
}

function IntakeReviewForm({
  initialReview,
}: {
  initialReview: TenderIntakeReview
}) {
  const {
    state,
    isHydrated,
    saveIntakeReviewDraft,
    completeIntakeReview,
  } = useOpportunities()
  const activeReview =
    state.intakeReviews.find(
      (review) => review.opportunityId === initialReview.opportunityId
    ) ?? initialReview
  const activeOpportunity = state.opportunities.find(
    (opportunity) => opportunity.id === initialReview.opportunityId
  )
  const defaultValues = useMemo(
    () => getDefaultValues(activeReview),
    [activeReview]
  )
  const toastTimeoutRef = useRef<number | null>(null)
  const hydratedReviewAppliedRef = useRef(false)
  const [savedDraft, setSavedDraft] =
    useState<IntakeReviewFormValues>(defaultValues)
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [completionMessage, setCompletionMessage] = useState<string | null>(
    null
  )

  const form = useForm<IntakeReviewFormValues>({
    resolver: zodResolver(intakeReviewSchema),
    defaultValues,
    mode: "onSubmit",
  })

  const watchedValues = useWatch({ control: form.control })
  const formCompletion = calculateCompletion(watchedValues)
  const reviewStatus = activeReview.status
  const reviewStage = activeReview.stage
  const reviewReadiness = activeReview.readiness
  const completionPercentage =
    reviewStatus === "Complete"
      ? 100
      : Math.min(99, Math.max(formCompletion, activeReview.completionPercentage))
  const pageTitle =
    activeOpportunity?.title ?? activeReview.tenderIdentity.tenderTitle
  const completionNotice =
    completionMessage ??
    (reviewStatus === "Complete"
      ? "Intake review complete. This opportunity is now staged for Assessment with 20% readiness."
      : null)

  const {
    fields: lotFields,
    append: appendLot,
    remove: removeLot,
  } = useFieldArray({
    control: form.control,
    name: "lots",
    keyName: "fieldKey",
  })

  const {
    fields: requirementFields,
    append: appendRequirement,
    remove: removeRequirement,
  } = useFieldArray({
    control: form.control,
    name: "eligibilityRequirements",
    keyName: "fieldKey",
  })

  const {
    register,
    formState: { errors },
  } = form

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        window.clearTimeout(toastTimeoutRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!isHydrated || hydratedReviewAppliedRef.current) {
      return
    }

    const nextValues = getDefaultValues(activeReview)
    form.reset(nextValues)
    setSavedDraft(nextValues)
    hydratedReviewAppliedRef.current = true
  }, [activeReview, form, isHydrated])

  function showToast(nextToast: ToastState) {
    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current)
    }

    setToast(nextToast)
    toastTimeoutRef.current = window.setTimeout(() => {
      setToast(null)
      toastTimeoutRef.current = null
    }, 4000)
  }

  function handleSaveProgress() {
    const values = form.getValues()
    const draftValues: TenderIntakeReviewDraftValues = values

    // Temporary localStorage demo draft only. Backend persistence and AI extraction come later.
    void saveIntakeReviewDraft(
      initialReview.opportunityId,
      draftValues,
      completionPercentage
    )
    setSavedDraft(values)
    setLastSavedAt(formatDateTime(new Date()))
    setCompletionMessage(null)
    showToast({
      tone: "success",
      message: "Progress saved locally for this review session.",
    })
  }

  async function handleMarkReviewComplete() {
    const isValid = await form.trigger(undefined, { shouldFocus: true })

    if (!isValid) {
      showToast({
        tone: "error",
        message:
          "Complete the required intake fields before marking this review complete.",
      })
      return
    }

    const values = form.getValues()
    const draftValues: TenderIntakeReviewDraftValues = values

    // Temporary localStorage demo transition only. Backend persistence and extraction audit trails come later.
    await completeIntakeReview(initialReview.opportunityId, draftValues)
    setSavedDraft(values)
    setLastSavedAt(formatDateTime(new Date()))
    setCompletionMessage(
      "Intake review complete. This opportunity is now staged for Assessment with 20% readiness."
    )
    showToast({
      tone: "success",
      message: "Review complete. Stage changed to Assessment.",
    })
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-col gap-4 border-b border-zinc-200 pb-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0 max-w-4xl">
          <Button
            variant="ghost"
            nativeButton={false}
            className="mb-2 -ml-2 rounded-lg text-zinc-600"
            render={<Link href="/opportunities" />}
          >
            <ArrowLeftIcon aria-hidden="true" />
            Back to Opportunities
          </Button>
          <p className="text-xs font-semibold uppercase tracking-normal text-amber-700">
            Tender intake review
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-normal text-zinc-950 sm:text-[1.9rem]">
            {pageTitle}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-600">
            Manually confirm tender information from the attached Rivers State
            Ministry of Works document before it enters assessment.
          </p>
          <OpportunityWorkflowNav
            opportunityId={initialReview.opportunityId}
            active="intake"
          />
        </div>
        <div className="grid min-w-0 gap-2 sm:grid-cols-3 xl:min-w-[28rem]">
          <ReviewMetric
            label="Review status"
            value={reviewStatus}
            tone={reviewStatus === "Complete" ? "success" : "warning"}
          />
          <ReviewMetric
            label="Completion"
            value={`${completionPercentage}%`}
            tone={completionPercentage === 100 ? "success" : "neutral"}
          />
          <ReviewMetric
            label="Readiness"
            value={`${reviewReadiness}%`}
            tone={reviewReadiness >= 20 ? "success" : "neutral"}
          />
        </div>
      </section>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        <DocumentPreviewPanel documentMeta={initialReview.document} />

        <section
          aria-labelledby="intake-review-form-heading"
          className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs"
        >
          <div className="border-b border-zinc-200 px-4 py-3">
            <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h2
                  id="intake-review-form-heading"
                  className="text-base font-semibold text-zinc-950"
                >
                  Intake Review Form
                </h2>
                <p className="mt-1 text-sm leading-6 text-zinc-500">
                  Confirm the document values staff can trust for the next
                  workflow stage.
                </p>
              </div>
              <Badge
                variant="outline"
                className={cn(
                  "rounded-md font-medium",
                  stageStyles[reviewStage]
                )}
              >
                {reviewStage}
              </Badge>
            </div>
            <div className="mt-3 flex min-w-0 flex-wrap gap-2">
              <Badge className="rounded-md border-amber-200 bg-amber-50 text-amber-800">
                Temporary demo data
              </Badge>
              <Badge className="rounded-md border-emerald-200 bg-emerald-50 text-emerald-800">
                Manually reviewed
              </Badge>
              <Badge className="rounded-md border-zinc-200 bg-zinc-50 text-zinc-700">
                Not AI-extracted
              </Badge>
            </div>
          </div>

          <div className="border-b border-zinc-200 bg-amber-50/70 px-4 py-3">
            <p className="flex items-start gap-2 text-sm leading-6 text-amber-950">
              <ClipboardCheckIcon
                aria-hidden="true"
                className="mt-1 size-4 shrink-0 text-amber-700"
              />
              All pre-filled values below are temporary demo data manually
              reviewed from the attached tender image. No OCR, AI extraction,
              persistence, APIs or database writes are connected.
            </p>
          </div>

          {completionNotice ? (
            <div
              role="status"
              aria-live="polite"
              className="flex min-w-0 flex-col gap-3 border-b border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium leading-6 text-emerald-800 sm:flex-row sm:items-center sm:justify-between"
            >
              <span>{completionNotice}</span>
              <Button
                variant="outline"
                nativeButton={false}
                className="w-full rounded-lg border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-100 sm:w-auto"
                render={<Link href="/opportunities" />}
              >
                <ArrowLeftIcon aria-hidden="true" />
                Return to Opportunities
              </Button>
            </div>
          ) : null}

          <form
            className="min-w-0"
            noValidate
            onSubmit={(event) => event.preventDefault()}
          >
            <div className="sticky top-[6.25rem] z-20 border-b border-zinc-200 bg-white/95 px-4 py-3 shadow-[0_1px_0_rgba(228,228,231,0.8)] backdrop-blur supports-backdrop-filter:bg-white/85 md:top-16">
              <div className="flex min-w-0 flex-col gap-3 2xl:flex-row 2xl:items-center 2xl:justify-between">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-medium text-zinc-900">
                    <FileCheck2Icon
                      aria-hidden="true"
                      className="size-4 shrink-0 text-slate-600"
                    />
                    <span className="min-w-0 break-words">
                      Draft reference: {savedDraft.tenderReference}
                    </span>
                  </p>
                  <p className="mt-1 text-xs leading-5 text-zinc-500">
                    {lastSavedAt
                      ? `Last saved locally ${lastSavedAt}`
                      : activeOpportunity
                        ? `Last updated ${activeOpportunity.lastUpdated}`
                        : "Not saved in this session yet"}
                    </p>
                </div>
                <div className="grid min-w-0 gap-2 sm:grid-cols-2 2xl:flex 2xl:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-lg bg-white"
                    onClick={handleSaveProgress}
                  >
                    <SaveIcon aria-hidden="true" />
                    Save Progress
                  </Button>
                  <Button
                    type="button"
                    className="rounded-lg bg-slate-950 hover:bg-slate-800"
                    onClick={() => {
                      void handleMarkReviewComplete()
                    }}
                  >
                    <ShieldCheckIcon aria-hidden="true" />
                    Mark Review Complete
                  </Button>
                </div>
              </div>
            </div>

            <div className="min-w-0 divide-y divide-zinc-200">
              <FormSection
                number="1"
                title="Tender Identity"
                description="Core naming, procuring agency and source details."
              >
                <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                  <TextField
                    id="tender-title"
                    label="Tender title"
                    required
                    registration={register("tenderTitle")}
                    error={errors.tenderTitle?.message}
                    className="sm:col-span-2"
                  />
                  <TextField
                    id="procuring-agency"
                    label="Procuring agency"
                    required
                    registration={register("procuringAgency")}
                    error={errors.procuringAgency?.message}
                  />
                  <TextField
                    id="tender-reference"
                    label="Tender reference"
                    required
                    registration={register("tenderReference")}
                    error={errors.tenderReference?.message}
                  />
                  <SelectField
                    id="procurement-type"
                    label="Procurement type"
                    required
                    registration={register("procurementType")}
                    error={errors.procurementType?.message}
                  >
                    <option value="Prequalification / Technical and Commercial Tender">
                      Prequalification / Technical and Commercial Tender
                    </option>
                    <option value="Open Competitive Tender">
                      Open Competitive Tender
                    </option>
                    <option value="Request for Quotation">
                      Request for Quotation
                    </option>
                    <option value="Expression of Interest">
                      Expression of Interest
                    </option>
                  </SelectField>
                  <SelectField
                    id="source"
                    label="Source"
                    required
                    registration={register("source")}
                    error={errors.source?.message}
                  >
                    {tenderSources.map((source) => (
                      <option key={source} value={source}>
                        {source}
                      </option>
                    ))}
                  </SelectField>
                </div>
              </FormSection>

              <FormSection
                number="2"
                title="Important Dates"
                description="Dates that drive collection, submission and opening planning."
              >
                <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                  <TextField
                    id="publication-date"
                    label="Publication date"
                    type="date"
                    required
                    registration={register("publicationDate")}
                    error={errors.publicationDate?.message}
                  />
                  <TextField
                    id="collection-deadline"
                    label="Tender collection deadline"
                    type="date"
                    required
                    registration={register("collectionDeadline")}
                    error={errors.collectionDeadline?.message}
                  />
                  <TextField
                    id="submission-deadline"
                    label="Submission deadline"
                    type="datetime-local"
                    required
                    registration={register("submissionDeadline")}
                    error={errors.submissionDeadline?.message}
                  />
                  <TextField
                    id="bid-opening-date"
                    label="Bid opening date"
                    type="datetime-local"
                    required
                    registration={register("bidOpeningDate")}
                    error={errors.bidOpeningDate?.message}
                  />
                </div>
              </FormSection>

              <FormSection
                number="3"
                title="Project Information"
                description="Scope, location, category and value context."
              >
                <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                  <SelectField
                    id="category"
                    label="Category"
                    required
                    registration={register("category")}
                    error={errors.category?.message}
                  >
                    {procurementCategories
                      .filter((category) => category !== "Unclassified")
                      .map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                  </SelectField>
                  <TextField
                    id="project-location"
                    label="Project location"
                    required
                    registration={register("projectLocation")}
                    error={errors.projectLocation?.message}
                  />
                  <TextField
                    id="estimated-value"
                    label="Estimated value"
                    required
                    registration={register("estimatedValue")}
                    error={errors.estimatedValue?.message}
                  />
                  <SelectField
                    id="currency"
                    label="Currency"
                    required
                    registration={register("currency")}
                    error={errors.currency?.message}
                  >
                    {currencyCodes.map((currency) => (
                      <option key={currency} value={currency}>
                        {currency}
                      </option>
                    ))}
                  </SelectField>
                  <TextareaField
                    id="description"
                    label="Description"
                    required
                    registration={register("description")}
                    error={errors.description?.message}
                    className="sm:col-span-2"
                    rows={3}
                  />
                </div>
              </FormSection>

              <FormSection
                number="4"
                title="Lots"
                description="Review each project lot before assessment planning."
                action={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="rounded-lg bg-white"
                    onClick={() =>
                      appendLot({
                        id: createTemporaryId("lot"),
                        lotNumber: "",
                        projectTitle: "",
                        location: "",
                      })
                    }
                  >
                    <PlusIcon aria-hidden="true" />
                    Add lot
                  </Button>
                }
              >
                <div className="space-y-3">
                  {lotFields.map((field, index) => (
                    <div
                      key={field.fieldKey}
                      className="min-w-0 rounded-lg border border-zinc-200 bg-zinc-50 p-3"
                    >
                      <input type="hidden" {...register(`lots.${index}.id`)} />
                      <div className="mb-3 flex min-w-0 items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-zinc-900">
                          Lot {index + 1}
                        </h3>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="rounded-md text-red-700 hover:bg-red-50 hover:text-red-800"
                          onClick={() => removeLot(index)}
                          aria-label={`Remove lot ${index + 1}`}
                        >
                          <Trash2Icon aria-hidden="true" />
                          Remove lot
                        </Button>
                      </div>
                      <div className="grid min-w-0 gap-3 md:grid-cols-[8rem_minmax(0,1fr)]">
                        <TextField
                          id={`lot-${index}-number`}
                          label="Lot number"
                          required
                          registration={register(`lots.${index}.lotNumber`)}
                          error={errors.lots?.[index]?.lotNumber?.message}
                        />
                        <TextField
                          id={`lot-${index}-title`}
                          label="Project title"
                          required
                          registration={register(`lots.${index}.projectTitle`)}
                          error={errors.lots?.[index]?.projectTitle?.message}
                        />
                        <TextField
                          id={`lot-${index}-location`}
                          label="Location"
                          required
                          registration={register(`lots.${index}.location`)}
                          error={errors.lots?.[index]?.location?.message}
                          className="md:col-span-2"
                        />
                      </div>
                    </div>
                  ))}
                  {typeof errors.lots?.message === "string" ? (
                    <ValidationMessage
                      id="lots-error"
                      message={errors.lots.message}
                    />
                  ) : null}
                </div>
              </FormSection>

              <FormSection
                number="5"
                title="Tender Costs and Security"
                description="Fees and security requirements for bid planning."
              >
                <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                  <TextField
                    id="tender-document-fee"
                    label="Tender document fee"
                    required
                    registration={register("tenderDocumentFee")}
                    error={errors.tenderDocumentFee?.message}
                  />
                  <CheckboxField
                    id="bid-security-required"
                    label="Bid security required"
                    registration={register("bidSecurityRequired")}
                  />
                  <TextField
                    id="bid-security-amount"
                    label="Bid security amount or percentage"
                    registration={register("bidSecurityAmountOrPercentage")}
                    error={errors.bidSecurityAmountOrPercentage?.message}
                    className="sm:col-span-2"
                  />
                </div>
              </FormSection>

              <FormSection
                number="6"
                title="Submission Instructions"
                description="Packaging, delivery method and copy requirements."
              >
                <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                  <SelectField
                    id="submission-method"
                    label="Submission method"
                    required
                    registration={register("submissionMethod")}
                    error={errors.submissionMethod?.message}
                  >
                    <option value="Physical submission">Physical submission</option>
                    <option value="Portal submission">Portal submission</option>
                    <option value="Email submission">Email submission</option>
                    <option value="Hybrid submission">Hybrid submission</option>
                  </SelectField>
                  <TextField
                    id="number-of-envelopes"
                    label="Number of envelopes"
                    required
                    registration={register("numberOfEnvelopes")}
                    error={errors.numberOfEnvelopes?.message}
                  />
                  <TextareaField
                    id="submission-address"
                    label="Submission address"
                    required
                    registration={register("submissionAddress")}
                    error={errors.submissionAddress?.message}
                    className="sm:col-span-2"
                    rows={3}
                  />
                  <TextField
                    id="number-of-hard-copies"
                    label="Number of hard copies"
                    required
                    registration={register("numberOfHardCopies")}
                    error={errors.numberOfHardCopies?.message}
                  />
                  <CheckboxField
                    id="soft-copy-required"
                    label="Soft copy required"
                    registration={register("softCopyRequired")}
                  />
                  <TextareaField
                    id="packaging-notes"
                    label="Packaging notes"
                    required
                    registration={register("packagingNotes")}
                    error={errors.packagingNotes?.message}
                    className="sm:col-span-2"
                    rows={4}
                  />
                </div>
              </FormSection>

              <FormSection
                number="7"
                title="Eligibility Requirements"
                description="Checklist items to prepare for compliance review."
                action={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="rounded-lg bg-white"
                    onClick={() =>
                      appendRequirement({
                        id: createTemporaryId("requirement"),
                        label: "",
                        mandatory: true,
                        notes: "",
                      })
                    }
                  >
                    <PlusIcon aria-hidden="true" />
                    Add requirement
                  </Button>
                }
              >
                <div className="space-y-3">
                  {requirementFields.map((field, index) => (
                    <div
                      key={field.fieldKey}
                      className="min-w-0 rounded-lg border border-zinc-200 bg-zinc-50 p-3"
                    >
                      <input
                        type="hidden"
                        {...register(`eligibilityRequirements.${index}.id`)}
                      />
                      <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_9rem_auto]">
                        <TextField
                          id={`requirement-${index}-label`}
                          label="Requirement"
                          required
                          registration={register(
                            `eligibilityRequirements.${index}.label`
                          )}
                          error={
                            errors.eligibilityRequirements?.[index]?.label
                              ?.message
                          }
                        />
                        <CheckboxField
                          id={`requirement-${index}-mandatory`}
                          label="Mandatory"
                          registration={register(
                            `eligibilityRequirements.${index}.mandatory`
                          )}
                          compact
                        />
                        <div className="flex items-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="w-full rounded-md text-red-700 hover:bg-red-50 hover:text-red-800 lg:w-auto"
                            onClick={() => removeRequirement(index)}
                            aria-label={`Remove eligibility requirement ${
                              index + 1
                            }`}
                          >
                            <Trash2Icon aria-hidden="true" />
                            Remove
                          </Button>
                        </div>
                        <TextareaField
                          id={`requirement-${index}-notes`}
                          label="Notes"
                          registration={register(
                            `eligibilityRequirements.${index}.notes`
                          )}
                          error={
                            errors.eligibilityRequirements?.[index]?.notes
                              ?.message
                          }
                          className="lg:col-span-3"
                          rows={2}
                          showProvenance={false}
                        />
                      </div>
                    </div>
                  ))}
                  {typeof errors.eligibilityRequirements?.message ===
                  "string" ? (
                    <ValidationMessage
                      id="eligibility-requirements-error"
                      message={errors.eligibilityRequirements.message}
                    />
                  ) : null}
                </div>
              </FormSection>
            </div>
          </form>
        </section>
      </div>

      {toast ? (
        <div
          role={toast.tone === "error" ? "alert" : "status"}
          aria-live={toast.tone === "error" ? "assertive" : "polite"}
          className={cn(
            "fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] items-start gap-3 rounded-lg border bg-white px-4 py-3 text-sm shadow-lg ring-1 ring-zinc-950/5 sm:max-w-sm",
            toast.tone === "success"
              ? "border-emerald-200 text-emerald-900"
              : "border-red-200 text-red-800"
          )}
        >
          {toast.tone === "success" ? (
            <CheckCircle2Icon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-emerald-600"
            />
          ) : (
            <AlertCircleIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-red-600"
            />
          )}
          <span className="font-medium">{toast.message}</span>
        </div>
      ) : null}
    </div>
  )
}

export function IntakeReviewClient({
  opportunityId,
}: {
  opportunityId: string
}) {
  const { state, isHydrated } = useOpportunities()
  const review = selectIntakeReview(state, opportunityId)

  if (!isHydrated) {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <Skeleton className="h-28 w-full rounded-lg" />
        <div className="grid min-w-0 gap-4 xl:grid-cols-2">
          <Skeleton className="h-[32rem] rounded-lg" />
          <Skeleton className="h-[32rem] rounded-lg" />
        </div>
      </div>
    )
  }

  if (!review) {
    return (
      <section className="rounded-lg border border-zinc-200 bg-white p-6 shadow-xs">
        <p className="text-xs font-semibold uppercase text-amber-700">
          Tender intake review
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

  return <IntakeReviewForm initialReview={review} />
}

function ReviewMetric({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone: "neutral" | "success" | "warning"
}) {
  return (
    <div className="min-w-0 rounded-lg border border-zinc-200 bg-white px-3 py-2 shadow-xs">
      <p className="text-[11px] font-semibold uppercase text-zinc-500">
        {label}
      </p>
      <p
        className={cn(
          "mt-1 truncate text-sm font-semibold tabular-nums",
          tone === "success" && "text-emerald-700",
          tone === "warning" && "text-amber-800",
          tone === "neutral" && "text-zinc-900"
        )}
      >
        {value}
      </p>
    </div>
  )
}

function FormSection({
  number,
  title,
  description,
  action,
  children,
}: {
  number: string
  title: string
  description: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="min-w-0 px-4 py-4">
      <div className="mb-3 flex min-w-0 flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 gap-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
            {number}
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-zinc-950">{title}</h3>
            <p className="mt-1 text-sm leading-6 text-zinc-500">
              {description}
            </p>
          </div>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="mb-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs leading-5 text-zinc-600">
        Section values are temporary demo data, manually reviewed, and not
        AI-extracted.
      </div>
      {children}
    </section>
  )
}

function TextField({
  id,
  label,
  registration,
  error,
  required,
  className,
  showProvenance = true,
  ...props
}: {
  id: string
  label: string
  registration: UseFormRegisterReturn
  error?: string
  required?: boolean
  showProvenance?: boolean
} & Omit<ComponentProps<typeof Input>, "id">) {
  return (
    <div className={cn("min-w-0", className)}>
      <FieldLabel id={id} label={label} required={required} />
      <Input
        id={id}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={getDescriptionIds(id, Boolean(error), showProvenance)}
        className="h-9 bg-white text-sm"
        {...registration}
        {...props}
      />
      <FieldFeedback id={id} error={error} showProvenance={showProvenance} />
    </div>
  )
}

function TextareaField({
  id,
  label,
  registration,
  error,
  required,
  className,
  showProvenance = true,
  ...props
}: {
  id: string
  label: string
  registration: UseFormRegisterReturn
  error?: string
  required?: boolean
  showProvenance?: boolean
} & Omit<ComponentProps<typeof Textarea>, "id">) {
  return (
    <div className={cn("min-w-0", className)}>
      <FieldLabel id={id} label={label} required={required} />
      <Textarea
        id={id}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={getDescriptionIds(id, Boolean(error), showProvenance)}
        className="bg-white text-sm"
        {...registration}
        {...props}
      />
      <FieldFeedback id={id} error={error} showProvenance={showProvenance} />
    </div>
  )
}

function SelectField({
  id,
  label,
  registration,
  error,
  required,
  className,
  children,
  showProvenance = true,
  ...props
}: {
  id: string
  label: string
  registration: UseFormRegisterReturn
  error?: string
  required?: boolean
  showProvenance?: boolean
} & Omit<ComponentProps<typeof Select>, "id">) {
  return (
    <div className={cn("min-w-0", className)}>
      <FieldLabel id={id} label={label} required={required} />
      <Select
        id={id}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={getDescriptionIds(id, Boolean(error), showProvenance)}
        className="h-9 bg-white text-sm"
        {...registration}
        {...props}
      >
        {children}
      </Select>
      <FieldFeedback id={id} error={error} showProvenance={showProvenance} />
    </div>
  )
}

function CheckboxField({
  id,
  label,
  registration,
  compact = false,
}: {
  id: string
  label: string
  registration: UseFormRegisterReturn
  compact?: boolean
}) {
  return (
    <div
      className={cn(
        "min-w-0 rounded-lg border border-zinc-200 bg-white px-3 py-2",
        compact && "self-end"
      )}
    >
      <label
        htmlFor={id}
        className="flex min-h-8 cursor-pointer items-center gap-2 text-sm font-medium text-zinc-800"
      >
        <input
          id={id}
          type="checkbox"
          className="size-4 rounded border-zinc-300 text-slate-950 accent-slate-950 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-amber-500/40"
          {...registration}
        />
        <span>{label}</span>
      </label>
    </div>
  )
}

function FieldLabel({
  id,
  label,
  required,
}: {
  id: string
  label: string
  required?: boolean
}) {
  return (
    <Label htmlFor={id} className="mb-1.5 text-xs font-semibold text-zinc-600">
      {label}
      {required ? (
        <span className="text-red-700" aria-hidden="true">
          *
        </span>
      ) : null}
      {required ? <span className="sr-only"> required</span> : null}
    </Label>
  )
}

function FieldFeedback({
  id,
  error,
  showProvenance,
}: {
  id: string
  error?: string
  showProvenance: boolean
}) {
  return (
    <>
      {showProvenance ? (
        <p id={`${id}-provenance`} className="mt-1 text-[11px] text-zinc-500">
          Temporary demo data - manually reviewed, not AI-extracted.
        </p>
      ) : null}
      {error ? <ValidationMessage id={`${id}-error`} message={error} /> : null}
    </>
  )
}

function ValidationMessage({ id, message }: { id: string; message: string }) {
  return (
    <p
      id={id}
      role="alert"
      className="mt-1 flex items-start gap-1.5 text-xs leading-5 text-red-700"
    >
      <AlertCircleIcon
        aria-hidden="true"
        className="mt-0.5 size-3.5 shrink-0"
      />
      {message}
    </p>
  )
}

function getDescriptionIds(
  id: string,
  hasError: boolean,
  showProvenance: boolean
) {
  const ids = [
    showProvenance ? `${id}-provenance` : null,
    hasError ? `${id}-error` : null,
  ].filter(Boolean)

  return ids.length > 0 ? ids.join(" ") : undefined
}
