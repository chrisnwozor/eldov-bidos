/**
 * Compliance document reference values shared by the demo store, the API
 * contracts and the UI. Plain constants and types only.
 */

export const complianceDocumentCategories = [
  "Corporate Registration",
  "Tax and Statutory Compliance",
  "Procurement Registration",
  "Financial Capacity",
  "Legal Declarations",
  "Governance and Policies",
  "Professional Credentials",
  "Insurance and Risk",
] as const

export type ComplianceDocumentCategory =
  (typeof complianceDocumentCategories)[number]

export const complianceDocumentTypes = [
  "CAC Certificate of Incorporation",
  "CAC Status Report",
  "Tax Clearance Certificate",
  "PENCOM Compliance Certificate",
  "ITF Compliance Certificate",
  "NSITF Compliance Certificate",
  "BPP Contractor Registration",
  "Audited Financial Statements",
  "Bank Reference Letter",
  "Sworn Affidavit",
  "Company Profile",
  "Anti-Corruption Policy",
  "Professional Licences",
  "Insurance Certificate",
] as const

export type ComplianceDocumentType = (typeof complianceDocumentTypes)[number]

export const complianceDocumentFileTypes = ["PDF", "PNG", "JPEG"] as const

export type ComplianceDocumentFileType =
  (typeof complianceDocumentFileTypes)[number]
