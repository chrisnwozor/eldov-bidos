"use client"

import { useEffect, type ReactNode } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Building2Icon, SaveIcon, UserRoundIcon } from "lucide-react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import type { Supplier, SupplierInput } from "@/lib/data"
import { supplierCategories, supplierStatuses } from "@/lib/data"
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

const supplierFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter the supplier name.")
    .max(200, "Keep the supplier name under 200 characters."),
  category: z.enum(supplierCategories),
  contactPerson: z
    .string()
    .trim()
    .max(200, "Keep the contact person under 200 characters."),
  phone: z.string().trim().max(60, "Keep the phone number under 60 characters."),
  email: z
    .string()
    .trim()
    .max(200, "Keep the email under 200 characters.")
    .refine(
      (value) => value === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
      "Enter a valid email address."
    ),
  address: z.string().trim().max(500, "Keep the address under 500 characters."),
  registrationNumber: z
    .string()
    .trim()
    .max(100, "Keep the registration number under 100 characters."),
  status: z.enum(supplierStatuses),
  rating: z.enum(["none", "1", "2", "3", "4", "5"]),
  notes: z.string().trim().max(5000, "Keep notes under 5000 characters."),
})

export type SupplierFormValues = z.infer<typeof supplierFormSchema>

const defaultValues: SupplierFormValues = {
  name: "",
  category: "Construction",
  contactPerson: "",
  phone: "",
  email: "",
  address: "",
  registrationNumber: "",
  status: "active",
  rating: "none",
  notes: "",
}

const ratingValues = ["none", "1", "2", "3", "4", "5"] as const

function toRatingValue(rating: number | null): SupplierFormValues["rating"] {
  if (rating === null) {
    return "none"
  }

  return ratingValues[rating] ?? "none"
}

function getFormValues(supplier: Supplier | null | undefined): SupplierFormValues {
  if (!supplier) {
    return defaultValues
  }

  return {
    name: supplier.name,
    category: supplier.category,
    contactPerson: supplier.contactPerson,
    phone: supplier.phone,
    email: supplier.email,
    address: supplier.address,
    registrationNumber: supplier.registrationNumber,
    status: supplier.status,
    rating: toRatingValue(supplier.rating),
    notes: supplier.notes,
  }
}

export function SupplierDialog({
  open,
  onOpenChange,
  onSave,
  supplier = null,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (values: SupplierInput) => void
  /** When set, the dialog edits this supplier instead of adding a new one. */
  supplier?: Supplier | null
}) {
  const isEditing = supplier !== null
  const {
    register,
    reset,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierFormSchema),
    defaultValues,
  })

  useEffect(() => {
    reset(open ? getFormValues(supplier) : defaultValues)
  }, [open, supplier, reset])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={handleSubmit((values) => {
            onSave({
              name: values.name.trim(),
              category: values.category,
              contactPerson: values.contactPerson.trim(),
              phone: values.phone.trim(),
              email: values.email.trim(),
              address: values.address.trim(),
              registrationNumber: values.registrationNumber.trim(),
              status: values.status,
              rating: values.rating === "none" ? null : Number(values.rating),
              notes: values.notes.trim(),
            })
            reset(defaultValues)
            onOpenChange(false)
          })}
        >
          <DialogHeader className="pr-12">
            <DialogTitle>
              {isEditing ? "Edit Supplier" : "Add Supplier"}
            </DialogTitle>
            <DialogDescription>
              {isEditing
                ? "Update supplier details, contact information and status."
                : "Capture the vendor profile used for eligibility and bid support."}
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="space-y-5">
            <FormSection
              title="Supplier Details"
              description="Core company identity and procurement category."
              icon={<Building2Icon className="size-4" />}
            >
              <FormField
                id="supplier-name"
                label="Supplier name"
                error={errors.name?.message}
                className="md:col-span-2"
              >
                <Input
                  id="supplier-name"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={
                    errors.name ? "supplier-name-error" : undefined
                  }
                  placeholder="Delta Shoreline Engineering Ltd"
                  {...register("name")}
                />
              </FormField>

              <FormField
                id="supplier-category"
                label="Category"
                error={errors.category?.message}
              >
                <Select
                  id="supplier-category"
                  aria-invalid={Boolean(errors.category)}
                  aria-describedby={
                    errors.category ? "supplier-category-error" : undefined
                  }
                  {...register("category")}
                >
                  {supplierCategories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                id="supplier-registration"
                label="CAC or registration number"
                error={errors.registrationNumber?.message}
              >
                <Input
                  id="supplier-registration"
                  aria-invalid={Boolean(errors.registrationNumber)}
                  aria-describedby={
                    errors.registrationNumber
                      ? "supplier-registration-error"
                      : undefined
                  }
                  placeholder="RC 1482933"
                  {...register("registrationNumber")}
                />
              </FormField>

              <FormField
                id="supplier-status"
                label="Status"
                error={errors.status?.message}
              >
                <Select
                  id="supplier-status"
                  aria-invalid={Boolean(errors.status)}
                  aria-describedby={
                    errors.status ? "supplier-status-error" : undefined
                  }
                  {...register("status")}
                >
                  {supplierStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status === "active" ? "Active" : "Inactive"}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                id="supplier-rating"
                label="Rating"
                error={errors.rating?.message}
              >
                <Select
                  id="supplier-rating"
                  aria-invalid={Boolean(errors.rating)}
                  aria-describedby={
                    errors.rating ? "supplier-rating-error" : undefined
                  }
                  {...register("rating")}
                >
                  <option value="none">Not rated</option>
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <option key={rating} value={`${rating}`}>
                      {rating} of 5
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                id="supplier-address"
                label="Address"
                error={errors.address?.message}
                className="md:col-span-2"
              >
                <Input
                  id="supplier-address"
                  aria-invalid={Boolean(errors.address)}
                  aria-describedby={
                    errors.address ? "supplier-address-error" : undefined
                  }
                  placeholder="18 Trans-Amadi Industrial Layout, Port Harcourt"
                  {...register("address")}
                />
              </FormField>
            </FormSection>

            <FormSection
              title="Contact And Notes"
              description="Daily contact for evidence requests and delivery follow-up."
              icon={<UserRoundIcon className="size-4" />}
            >
              <FormField
                id="supplier-contact-person"
                label="Contact person"
                error={errors.contactPerson?.message}
              >
                <Input
                  id="supplier-contact-person"
                  aria-invalid={Boolean(errors.contactPerson)}
                  aria-describedby={
                    errors.contactPerson
                      ? "supplier-contact-person-error"
                      : undefined
                  }
                  placeholder="Emeka Okafor"
                  {...register("contactPerson")}
                />
              </FormField>

              <FormField
                id="supplier-phone"
                label="Phone"
                error={errors.phone?.message}
              >
                <Input
                  id="supplier-phone"
                  type="tel"
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={
                    errors.phone ? "supplier-phone-error" : undefined
                  }
                  placeholder="+234 803 555 0142"
                  {...register("phone")}
                />
              </FormField>

              <FormField
                id="supplier-email"
                label="Email"
                error={errors.email?.message}
                className="md:col-span-2"
              >
                <Input
                  id="supplier-email"
                  type="email"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={
                    errors.email ? "supplier-email-error" : undefined
                  }
                  placeholder="contact@supplier.example"
                  {...register("email")}
                />
              </FormField>

              <FormField
                id="supplier-notes"
                label="Notes"
                error={errors.notes?.message}
                className="md:col-span-2"
              >
                <Textarea
                  id="supplier-notes"
                  aria-invalid={Boolean(errors.notes)}
                  aria-describedby={
                    errors.notes ? "supplier-notes-error" : undefined
                  }
                  placeholder="Compliance evidence on file, delivery history or risks"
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
              disabled={isSubmitting}
            >
              <SaveIcon aria-hidden="true" />
              {isEditing ? "Save Changes" : "Save Supplier"}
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
