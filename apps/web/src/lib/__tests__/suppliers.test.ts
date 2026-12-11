import { describe, expect, it } from "vitest"

import type { Supplier } from "@/lib/suppliers"
import {
  countActiveSuppliers,
  filterSuppliers,
  getAverageSupplierRating,
  getDefaultSupplierFilters,
  getSupplierRatingLabel,
  hasActiveSupplierFilters,
  supplierCategories,
} from "@/lib/suppliers"

function createSupplier(overrides: Partial<Supplier> = {}): Supplier {
  return {
    id: "supplier-test",
    name: "Delta Shoreline Engineering",
    category: "Construction",
    contactPerson: "Emeka Okafor",
    phone: "+234 803 555 0142",
    email: "emeka@example.com",
    address: "Port Harcourt",
    registrationNumber: "RC 1482933",
    status: "active",
    rating: 4,
    notes: "",
    opportunityIds: [],
    ...overrides,
  }
}

describe("supplier reference data", () => {
  it("covers the common procurement categories", () => {
    expect(supplierCategories).toContain("Construction")
    expect(supplierCategories).toContain("Medical Equipment")
    expect(supplierCategories).toContain("IT")
    expect(supplierCategories).toContain("Logistics")
  })
})

describe("filterSuppliers", () => {
  const suppliers = [
    createSupplier(),
    createSupplier({
      id: "supplier-medplus",
      name: "MedPlus Diagnostics",
      category: "Medical Equipment",
      contactPerson: "Hauwa Sadiq",
      email: "hauwa@example.com",
      registrationNumber: "RC 1720445",
      rating: 5,
    }),
    createSupplier({
      id: "supplier-northgate",
      name: "Northgate Logistics",
      category: "Logistics",
      status: "inactive",
      rating: 3,
    }),
  ]

  it("returns every supplier for the default filters", () => {
    expect(filterSuppliers(suppliers, getDefaultSupplierFilters())).toHaveLength(
      3
    )
    expect(hasActiveSupplierFilters(getDefaultSupplierFilters())).toBe(false)
  })

  it("matches name, contact person, email and registration number", () => {
    expect(
      filterSuppliers(suppliers, {
        ...getDefaultSupplierFilters(),
        query: "medplus",
      }).map((supplier) => supplier.id)
    ).toEqual(["supplier-medplus"])
    expect(
      filterSuppliers(suppliers, {
        ...getDefaultSupplierFilters(),
        query: "hauwa",
      }).map((supplier) => supplier.id)
    ).toEqual(["supplier-medplus"])
    expect(
      filterSuppliers(suppliers, {
        ...getDefaultSupplierFilters(),
        query: "rc 1720445",
      }).map((supplier) => supplier.id)
    ).toEqual(["supplier-medplus"])
  })

  it("filters by category and status", () => {
    expect(
      filterSuppliers(suppliers, {
        ...getDefaultSupplierFilters(),
        category: "Logistics",
      }).map((supplier) => supplier.id)
    ).toEqual(["supplier-northgate"])
    expect(
      filterSuppliers(suppliers, {
        ...getDefaultSupplierFilters(),
        status: "inactive",
      }).map((supplier) => supplier.id)
    ).toEqual(["supplier-northgate"])
    expect(
      hasActiveSupplierFilters({
        ...getDefaultSupplierFilters(),
        status: "active",
      })
    ).toBe(true)
  })
})

describe("supplier summary helpers", () => {
  it("counts active suppliers", () => {
    expect(
      countActiveSuppliers([
        createSupplier(),
        createSupplier({ id: "inactive-one", status: "inactive" }),
      ])
    ).toBe(1)
  })

  it("averages only the recorded ratings", () => {
    expect(
      getAverageSupplierRating([
        createSupplier({ rating: 5 }),
        createSupplier({ id: "two", rating: 4 }),
        createSupplier({ id: "three", rating: null }),
      ])
    ).toBe(4.5)
    expect(
      getAverageSupplierRating([createSupplier({ rating: null })])
    ).toBeNull()
  })

  it("labels an empty rating", () => {
    expect(getSupplierRatingLabel(null)).toBe("Not rated")
    expect(getSupplierRatingLabel(3)).toBe("3 of 5")
  })
})
