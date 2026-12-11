/**
 * Supplier domain types and pure rules.
 *
 * A supplier is a vendor or partner that the bid team can link to one or more
 * opportunities. Suppliers are deactivated, never deleted, so their history
 * stays intact.
 */

export const supplierCategories = [
  "Construction",
  "Medical Equipment",
  "IT",
  "Logistics",
  "Consultancy Services",
  "Security Systems",
  "Power and Energy",
  "Water Infrastructure",
  "Facilities Management",
  "Other",
] as const

export type SupplierCategory = (typeof supplierCategories)[number]

export const supplierStatuses = ["active", "inactive"] as const

export type SupplierStatus = (typeof supplierStatuses)[number]

export type Supplier = {
  id: string
  name: string
  category: SupplierCategory
  contactPerson: string
  phone: string
  email: string
  address: string
  /** CAC number or other business registration number. */
  registrationNumber: string
  status: SupplierStatus
  /** Optional 1-5 rating. Null means the supplier is not rated yet. */
  rating: number | null
  notes: string
  /** Opportunities this supplier is linked to. */
  opportunityIds: string[]
}

export type SupplierInput = Omit<Supplier, "id" | "opportunityIds">

export type SupplierFilters = {
  query: string
  category: SupplierCategory | "all"
  status: SupplierStatus | "all"
}

export function getDefaultSupplierFilters(): SupplierFilters {
  return { query: "", category: "all", status: "all" }
}

export function hasActiveSupplierFilters(filters: SupplierFilters): boolean {
  return (
    filters.query.trim().length > 0 ||
    filters.category !== "all" ||
    filters.status !== "all"
  )
}

export function filterSuppliers(
  suppliers: readonly Supplier[],
  filters: SupplierFilters
): Supplier[] {
  const query = filters.query.trim().toLowerCase()

  return suppliers.filter((supplier) => {
    const matchesQuery =
      query.length === 0 ||
      supplier.name.toLowerCase().includes(query) ||
      supplier.contactPerson.toLowerCase().includes(query) ||
      supplier.email.toLowerCase().includes(query) ||
      supplier.registrationNumber.toLowerCase().includes(query)
    const matchesCategory =
      filters.category === "all" || supplier.category === filters.category
    const matchesStatus =
      filters.status === "all" || supplier.status === filters.status

    return matchesQuery && matchesCategory && matchesStatus
  })
}

export function getSupplierRatingLabel(rating: number | null): string {
  return rating === null ? "Not rated" : `${rating} of 5`
}

export function countActiveSuppliers(suppliers: readonly Supplier[]): number {
  return suppliers.filter((supplier) => supplier.status === "active").length
}

export function getAverageSupplierRating(
  suppliers: readonly Supplier[]
): number | null {
  const ratings = suppliers
    .map((supplier) => supplier.rating)
    .filter((rating): rating is number => rating !== null)

  if (ratings.length === 0) {
    return null
  }

  const total = ratings.reduce((sum, rating) => sum + rating, 0)

  return Math.round((total / ratings.length) * 10) / 10
}
