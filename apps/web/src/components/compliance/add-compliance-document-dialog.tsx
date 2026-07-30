"use client"

import { useEffect, useState, type ReactNode } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { FileTextIcon, FileUpIcon, SaveIcon, ShieldCheckIcon } from "lucide-react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import type {
  ComplianceDocumentInput,
  ComplianceDocumentRecord,
  ComplianceDocumentType,
} from "@/lib/demo-compliance-store"
import {
  complianceDocumentCategories,
  complianceDocumentTypes,
  getAcceptedComplianceFileType,
  getComplianceDocumentTypeMetadata,
} from "@/lib/demo-compliance-store"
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

export type ComplianceDocumentDialogMode = "add" | "edit" | "replace"

function isDateInputValue(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
}

const optionalDateSchema = z
  .string()
  .refine(
    (value) => value.length === 0 || isDateInputValue(value),
    "Enter a valid date."
  )

const complianceDocumentSchema = z
  .object({
    documentType: z.enum(complianceDocumentTypes),
    customDocumentName: z
      .string()
      .trim()
      .max(120, "Keep the custom document name under 120 characters."),
    category: z.enum(complianceDocumentCategories),
    certificateNumber: z
      .string()
      .trim()
      .max(80, "Keep the certificate or reference number under 80 characters."),
    issuingAuthority: z
      .string()
      .trim()
      .min(2, "Enter the issuing authority.")
      .max(120, "Keep the issuing authority under 120 characters."),
    issueDate: optionalDateSchema,
    expiryDate: optionalDateSchema,
    notes: z.string().trim().max(500, "Keep notes under 500 characters."),
    fileName: z.string(),
  })
  .superRefine((values, context) => {
    if (
      values.issueDate &&
      values.expiryDate &&
      Date.parse(values.expiryDate) < Date.parse(values.issueDate)
    ) {
      context.addIssue({
        code: "custom",
        path: ["expiryDate"],
        message: "Expiry date must be on or after the issue date.",
      })
    }
  })

export type AddComplianceDocumentFormValues = z.infer<
  typeof complianceDocumentSchema
>

function getDefaultValues(
  document?: ComplianceDocumentRecord | null
): AddComplianceDocumentFormValues {
  const documentType =
    document?.documentType ?? "CAC Certificate of Incorporation"
  const metadata = getComplianceDocumentTypeMetadata(documentType)
  const documentName =
    document && document.documentName !== document.documentType
      ? document.documentName
      : ""

  return {
    documentType,
    customDocumentName: documentName,
    category: document?.category ?? metadata.category,
    certificateNumber: document?.certificateNumber ?? "",
    issuingAuthority: document?.issuingAuthority ?? metadata.issuingAuthority,
    issueDate: document?.issueDate ?? "",
    expiryDate: document?.expiryDate ?? "",
    notes: document?.notes ?? "",
    fileName: document?.fileName ?? "",
  }
}

export function AddComplianceDocumentDialog({
  open,
  mode,
  document,
  onOpenChange,
  onSave,
}: {
  open: boolean
  mode: ComplianceDocumentDialogMode
  document: ComplianceDocumentRecord | null
  onOpenChange: (open: boolean) => void
  onSave: (values: ComplianceDocumentInput) => void
}) {
  const [fileError, setFileError] = useState<string | null>(null)
  const defaultValues = getDefaultValues(document)
  const {
    register,
    reset,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AddComplianceDocumentFormValues>({
    resolver: zodResolver(complianceDocumentSchema),
    defaultValues,
  })
  const documentTypeField = register("documentType")
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null)
  const displayFileName =
    selectedFileName ?? (open ? document?.fileName ?? null : null)

  useEffect(() => {
    if (open) {
      const nextDefaultValues = getDefaultValues(document)

      reset(nextDefaultValues)
      return
    }

    reset(getDefaultValues(null))
  }, [document, open, reset])

  const title =
    mode === "edit"
      ? "Edit Document"
      : mode === "replace"
        ? "Replace File"
        : "Add Document"
  const description =
    mode === "replace"
      ? "Select replacement evidence and confirm the document metadata."
      : "Capture compliance metadata, dates and document evidence."
  const saveLabel =
    mode === "edit"
      ? "Save Changes"
      : mode === "replace"
        ? "Save Replacement"
        : "Save Document"

  function handleDocumentTypeChange(
    event: React.ChangeEvent<HTMLSelectElement>
  ) {
    documentTypeField.onChange(event)
    const documentType = event.target.value as ComplianceDocumentType
    const metadata = getComplianceDocumentTypeMetadata(documentType)

    setValue("category", metadata.category, { shouldValidate: true })
    setValue("issuingAuthority", metadata.issuingAuthority, {
      shouldValidate: true,
    })
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null

    if (!file) {
      return
    }

    const fileType = getAcceptedComplianceFileType(file.name)

    if (!fileType) {
      setFileError("Choose a PDF, PNG or JPEG file.")
      event.currentTarget.value = ""
      return
    }

    setValue("fileName", file.name, {
      shouldDirty: true,
      shouldValidate: true,
    })
    setSelectedFileName(file.name)
    setFileError(null)
  }

  function handleDialogOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setSelectedFileName(null)
      setFileError(null)
    }

    onOpenChange(nextOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="max-w-4xl">
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={handleSubmit((values) => {
            const submittedFileName = values.fileName.trim() || null

            if (fileError) {
              return
            }

            if (
              mode === "replace" &&
              document &&
              submittedFileName === document.fileName
            ) {
              setFileError("Choose a replacement PDF, PNG or JPEG file.")
              return
            }

            const fileType = submittedFileName
              ? getAcceptedComplianceFileType(submittedFileName)
              : null

            onSave({
              documentId: document?.id,
              documentType: values.documentType,
              documentName:
                values.customDocumentName.trim() || values.documentType,
              category: values.category,
              certificateNumber: values.certificateNumber.trim(),
              issuingAuthority: values.issuingAuthority.trim(),
              issueDate: values.issueDate || null,
              expiryDate: values.expiryDate || null,
              notes: values.notes.trim(),
              fileName: submittedFileName,
              fileType,
            })
            reset(getDefaultValues(null))
            setSelectedFileName(null)
            setFileError(null)
            onOpenChange(false)
          })}
        >
          <DialogHeader className="pr-12">
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>

          <DialogBody className="space-y-5">
            <FormSection
              title="Document Details"
              description="Core identifiers used when building bid eligibility packs."
              icon={<ShieldCheckIcon className="size-4" />}
            >
              <FormField
                id="document-type"
                label="Document type"
                error={errors.documentType?.message}
              >
                <Select
                  id="document-type"
                  aria-invalid={Boolean(errors.documentType)}
                  aria-describedby={
                    errors.documentType ? "document-type-error" : undefined
                  }
                  {...documentTypeField}
                  onChange={handleDocumentTypeChange}
                >
                  {complianceDocumentTypes.map((documentType) => (
                    <option key={documentType} value={documentType}>
                      {documentType}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                id="custom-document-name"
                label="Custom document name"
                error={errors.customDocumentName?.message}
              >
                <Input
                  id="custom-document-name"
                  aria-invalid={Boolean(errors.customDocumentName)}
                  aria-describedby={
                    errors.customDocumentName
                      ? "custom-document-name-error"
                      : undefined
                  }
                  placeholder="Optional display name"
                  {...register("customDocumentName")}
                />
              </FormField>

              <FormField
                id="document-category"
                label="Category"
                error={errors.category?.message}
              >
                <Select
                  id="document-category"
                  aria-invalid={Boolean(errors.category)}
                  aria-describedby={
                    errors.category ? "document-category-error" : undefined
                  }
                  {...register("category")}
                >
                  {complianceDocumentCategories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                id="certificate-number"
                label="Certificate or reference number"
                error={errors.certificateNumber?.message}
              >
                <Input
                  id="certificate-number"
                  aria-invalid={Boolean(errors.certificateNumber)}
                  aria-describedby={
                    errors.certificateNumber
                      ? "certificate-number-error"
                      : undefined
                  }
                  placeholder="FIRS/TCC/2026/ABJ/4482"
                  {...register("certificateNumber")}
                />
              </FormField>

              <FormField
                id="issuing-authority"
                label="Issuing authority"
                error={errors.issuingAuthority?.message}
                className="md:col-span-2"
              >
                <Input
                  id="issuing-authority"
                  aria-invalid={Boolean(errors.issuingAuthority)}
                  aria-describedby={
                    errors.issuingAuthority
                      ? "issuing-authority-error"
                      : undefined
                  }
                  placeholder="Corporate Affairs Commission"
                  {...register("issuingAuthority")}
                />
              </FormField>
            </FormSection>

            <FormSection
              title="Dates And Notes"
              description="Expiry dates are used to flag tender disqualification risk."
              icon={<FileTextIcon className="size-4" />}
            >
              <FormField
                id="issue-date"
                label="Issue date"
                error={errors.issueDate?.message}
              >
                <Input
                  id="issue-date"
                  type="date"
                  aria-invalid={Boolean(errors.issueDate)}
                  aria-describedby={
                    errors.issueDate ? "issue-date-error" : undefined
                  }
                  {...register("issueDate")}
                />
              </FormField>

              <FormField
                id="expiry-date"
                label="Expiry date"
                error={errors.expiryDate?.message}
              >
                <Input
                  id="expiry-date"
                  type="date"
                  aria-invalid={Boolean(errors.expiryDate)}
                  aria-describedby={
                    errors.expiryDate ? "expiry-date-error" : undefined
                  }
                  {...register("expiryDate")}
                />
              </FormField>

              <FormField
                id="document-notes"
                label="Notes"
                error={errors.notes?.message}
                className="md:col-span-2"
              >
                <Textarea
                  id="document-notes"
                  aria-invalid={Boolean(errors.notes)}
                  aria-describedby={
                    errors.notes ? "document-notes-error" : undefined
                  }
                  placeholder="Renewal owner, tender usage constraints or review notes"
                  {...register("notes")}
                />
              </FormField>
            </FormSection>

            <section className="min-w-0 rounded-lg border border-zinc-200 bg-white p-4">
              <div className="flex min-w-0 items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
                >
                  <FileUpIcon className="size-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-zinc-950">
                    File Upload
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-zinc-500">
                    PDF, PNG, JPG and JPEG files are accepted.
                  </p>
                </div>
              </div>

              <label
                htmlFor="compliance-file"
                className="mt-4 flex min-w-0 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-4 py-6 text-center transition-colors hover:border-amber-500 hover:bg-amber-50/40 focus-within:border-amber-500 focus-within:ring-3 focus-within:ring-amber-500/20"
              >
                <FileUpIcon
                  aria-hidden="true"
                  className="size-5 text-zinc-500"
                />
                <span className="mt-2 max-w-full truncate text-sm font-medium text-zinc-950">
                  {displayFileName ?? "Choose document file"}
                </span>
                <span className="mt-1 text-xs text-zinc-500">
                  PDF, PNG, JPG or JPEG
                </span>
                <Input
                  id="compliance-file"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                  className="sr-only"
                  onChange={handleFileChange}
                />
              </label>
              {fileError ? (
                <p className="mt-2 text-xs font-medium text-red-700">
                  {fileError}
                </p>
              ) : null}
            </section>
          </DialogBody>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-lg bg-white"
              onClick={() => handleDialogOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="rounded-lg bg-slate-950 hover:bg-slate-800"
              disabled={isSubmitting}
            >
              <SaveIcon aria-hidden="true" />
              {saveLabel}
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
  icon,
  children,
}: {
  title: string
  description: string
  icon: ReactNode
  children: ReactNode
}) {
  return (
    <section className="min-w-0 rounded-lg border border-zinc-200 bg-white p-4">
      <div className="flex min-w-0 items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
        >
          {icon}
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
