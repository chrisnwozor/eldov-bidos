"use client"

import { useEffect, useSyncExternalStore } from "react"

const demoComplianceStoreKey = "eldov-bidos-demo-compliance-store-v1"

export const complianceDocumentStatuses = [
  "Valid",
  "Expiring Soon",
  "Expired",
  "Missing",
  "Under Review",
] as const

export type ComplianceDocumentStatus =
  (typeof complianceDocumentStatuses)[number]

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

export type ComplianceDocumentFileType = "PDF" | "PNG" | "JPEG"

export type ComplianceDocumentReviewState = "Under Review" | null

export type ComplianceDocumentRecord = {
  id: string
  documentType: ComplianceDocumentType
  documentName: string
  category: ComplianceDocumentCategory
  certificateNumber: string
  issuingAuthority: string
  issueDate: string | null
  expiryDate: string | null
  notes: string
  fileName: string | null
  fileType: ComplianceDocumentFileType | null
  reviewState: ComplianceDocumentReviewState
  lastUpdated: string
  createdAt: string
}

export type ComplianceDocumentInput = {
  documentId?: string
  documentType: ComplianceDocumentType
  documentName: string
  category: ComplianceDocumentCategory
  certificateNumber: string
  issuingAuthority: string
  issueDate: string | null
  expiryDate: string | null
  notes: string
  fileName: string | null
  fileType: ComplianceDocumentFileType | null
}

export type DemoComplianceStoreState = {
  version: 1
  documents: ComplianceDocumentRecord[]
}

export type ComplianceDocumentSaveResult = {
  document: ComplianceDocumentRecord
  action: "created" | "updated"
}

type StoreListener = () => void

type ComplianceDocumentTypeMetadata = {
  category: ComplianceDocumentCategory
  issuingAuthority: string
}

export const complianceDocumentTypeMetadata: Record<
  ComplianceDocumentType,
  ComplianceDocumentTypeMetadata
> = {
  "CAC Certificate of Incorporation": {
    category: "Corporate Registration",
    issuingAuthority: "Corporate Affairs Commission",
  },
  "CAC Status Report": {
    category: "Corporate Registration",
    issuingAuthority: "Corporate Affairs Commission",
  },
  "Tax Clearance Certificate": {
    category: "Tax and Statutory Compliance",
    issuingAuthority: "Federal Inland Revenue Service",
  },
  "PENCOM Compliance Certificate": {
    category: "Tax and Statutory Compliance",
    issuingAuthority: "National Pension Commission",
  },
  "ITF Compliance Certificate": {
    category: "Tax and Statutory Compliance",
    issuingAuthority: "Industrial Training Fund",
  },
  "NSITF Compliance Certificate": {
    category: "Tax and Statutory Compliance",
    issuingAuthority: "Nigeria Social Insurance Trust Fund",
  },
  "BPP Contractor Registration": {
    category: "Procurement Registration",
    issuingAuthority: "Bureau of Public Procurement",
  },
  "Audited Financial Statements": {
    category: "Financial Capacity",
    issuingAuthority: "Eldov external auditors",
  },
  "Bank Reference Letter": {
    category: "Financial Capacity",
    issuingAuthority: "Zenith Bank Plc",
  },
  "Sworn Affidavit": {
    category: "Legal Declarations",
    issuingAuthority: "Federal High Court Registry",
  },
  "Company Profile": {
    category: "Corporate Registration",
    issuingAuthority: "Eldov Procurement Team",
  },
  "Anti-Corruption Policy": {
    category: "Governance and Policies",
    issuingAuthority: "Eldov Compliance Office",
  },
  "Professional Licences": {
    category: "Professional Credentials",
    issuingAuthority: "Relevant professional bodies",
  },
  "Insurance Certificate": {
    category: "Insurance and Risk",
    issuingAuthority: "Leadway Assurance",
  },
}

const listeners = new Set<StoreListener>()
let currentState = createDefaultDemoComplianceState()
let hydrated = false
let currentError: string | null = null

export function getDateInputValue(date: Date) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, "0")
  const day = `${date.getDate()}`.padStart(2, "0")

  return `${year}-${month}-${day}`
}

export function getToday() {
  return new Date()
}

export function getComplianceDocumentTypeMetadata(
  documentType: ComplianceDocumentType
) {
  return complianceDocumentTypeMetadata[documentType]
}

export function getAcceptedComplianceFileType(
  fileName: string
): ComplianceDocumentFileType | null {
  const extension = fileName.split(".").pop()?.toLowerCase()

  if (extension === "pdf") {
    return "PDF"
  }

  if (extension === "png") {
    return "PNG"
  }

  if (extension === "jpg" || extension === "jpeg") {
    return "JPEG"
  }

  return null
}

export function parseDateInputValue(value: string) {
  return new Date(`${value}T00:00:00`)
}

function getStartOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function getDaysUntilExpiry(expiryDate: string, today = getToday()) {
  const expiry = parseDateInputValue(expiryDate)
  const current = getStartOfDay(today)
  const millisecondsPerDay = 24 * 60 * 60 * 1000

  return Math.ceil((expiry.getTime() - current.getTime()) / millisecondsPerDay)
}

export function getComplianceDocumentStatus(
  document: ComplianceDocumentRecord,
  today = getToday()
): ComplianceDocumentStatus {
  if (!document.fileName) {
    return "Missing"
  }

  if (document.reviewState === "Under Review") {
    return "Under Review"
  }

  if (!document.expiryDate) {
    return "Valid"
  }

  const daysUntilExpiry = getDaysUntilExpiry(document.expiryDate, today)

  if (daysUntilExpiry < 0) {
    return "Expired"
  }

  if (daysUntilExpiry <= 30) {
    return "Expiring Soon"
  }

  return "Valid"
}

export function getComplianceStatusHelper(
  document: ComplianceDocumentRecord,
  today = getToday()
) {
  const status = getComplianceDocumentStatus(document, today)

  if (status === "Missing") {
    return "No file uploaded"
  }

  if (status === "Under Review") {
    return "Awaiting internal review"
  }

  if (!document.expiryDate) {
    return "No expiry date"
  }

  const daysUntilExpiry = getDaysUntilExpiry(document.expiryDate, today)
  const absoluteDays = Math.abs(daysUntilExpiry)
  const dayLabel = absoluteDays === 1 ? "day" : "days"

  if (daysUntilExpiry < 0) {
    return `${absoluteDays} ${dayLabel} overdue`
  }

  if (daysUntilExpiry === 0) {
    return "Expires today"
  }

  return `${daysUntilExpiry} ${dayLabel} remaining`
}

function createDocumentId(documentType: ComplianceDocumentType) {
  return documentType
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

function createDocumentRecord(
  document: Omit<ComplianceDocumentRecord, "id">
): ComplianceDocumentRecord {
  return {
    id: createDocumentId(document.documentType),
    ...document,
  }
}

function createMissingDocumentRecord(
  documentType: ComplianceDocumentType,
  lastUpdated = "2026-07-30"
): ComplianceDocumentRecord {
  const metadata = complianceDocumentTypeMetadata[documentType]

  return createDocumentRecord({
    documentType,
    documentName: documentType,
    category: metadata.category,
    certificateNumber: "",
    issuingAuthority: metadata.issuingAuthority,
    issueDate: null,
    expiryDate: null,
    notes: "",
    fileName: null,
    fileType: null,
    reviewState: null,
    lastUpdated,
    createdAt: lastUpdated,
  })
}

function createDefaultDemoComplianceState(): DemoComplianceStoreState {
  return {
    version: 1,
    documents: [
      createDocumentRecord({
        documentType: "CAC Certificate of Incorporation",
        documentName: "CAC Certificate of Incorporation",
        category: "Corporate Registration",
        certificateNumber: "RC 1439826",
        issuingAuthority: "Corporate Affairs Commission",
        issueDate: "2019-04-18",
        expiryDate: null,
        notes:
          "Primary incorporation evidence used for federal and state bid registrations.",
        fileName: "cac-certificate-of-incorporation.pdf",
        fileType: "PDF",
        reviewState: null,
        lastUpdated: "2026-07-18",
        createdAt: "2026-07-18",
      }),
      createDocumentRecord({
        documentType: "CAC Status Report",
        documentName: "CAC Status Report",
        category: "Corporate Registration",
        certificateNumber: "CAC/SR/2026/0712",
        issuingAuthority: "Corporate Affairs Commission",
        issueDate: "2026-05-12",
        expiryDate: "2026-08-21",
        notes:
          "Current status extract should be refreshed before late August tenders.",
        fileName: "cac-status-report-may-2026.pdf",
        fileType: "PDF",
        reviewState: null,
        lastUpdated: "2026-07-29",
        createdAt: "2026-05-12",
      }),
      createDocumentRecord({
        documentType: "Tax Clearance Certificate",
        documentName: "Tax Clearance Certificate",
        category: "Tax and Statutory Compliance",
        certificateNumber: "FIRS/TCC/2026/ABJ/4482",
        issuingAuthority: "Federal Inland Revenue Service",
        issueDate: "2026-01-10",
        expiryDate: "2026-12-31",
        notes:
          "Covers assessment years 2023, 2024 and 2025 for company income tax.",
        fileName: "firs-tax-clearance-2026.pdf",
        fileType: "PDF",
        reviewState: null,
        lastUpdated: "2026-07-23",
        createdAt: "2026-01-10",
      }),
      createMissingDocumentRecord("PENCOM Compliance Certificate"),
      createDocumentRecord({
        documentType: "ITF Compliance Certificate",
        documentName: "ITF Compliance Certificate",
        category: "Tax and Statutory Compliance",
        certificateNumber: "ITF/ABJ/2025/7391",
        issuingAuthority: "Industrial Training Fund",
        issueDate: "2025-09-15",
        expiryDate: "2026-08-09",
        notes: "Renewal request has been raised with finance operations.",
        fileName: "itf-compliance-certificate-2025.pdf",
        fileType: "PDF",
        reviewState: null,
        lastUpdated: "2026-07-24",
        createdAt: "2025-09-15",
      }),
      createDocumentRecord({
        documentType: "NSITF Compliance Certificate",
        documentName: "NSITF Compliance Certificate",
        category: "Tax and Statutory Compliance",
        certificateNumber: "NSITF/ABJ/2025/2219",
        issuingAuthority: "Nigeria Social Insurance Trust Fund",
        issueDate: "2025-07-21",
        expiryDate: "2026-07-20",
        notes: "Expired certificate is a blocker for active compliance packs.",
        fileName: "nsitf-compliance-certificate-2025.pdf",
        fileType: "PDF",
        reviewState: null,
        lastUpdated: "2026-07-30",
        createdAt: "2025-07-21",
      }),
      createDocumentRecord({
        documentType: "BPP Contractor Registration",
        documentName: "BPP Contractor Registration",
        category: "Procurement Registration",
        certificateNumber: "BPP/CRS/ABJ/2026/1164",
        issuingAuthority: "Bureau of Public Procurement",
        issueDate: "2026-02-03",
        expiryDate: "2027-02-02",
        notes: "Profile aligns with civil works, ICT services and consultancy.",
        fileName: "bpp-contractor-registration-2026.pdf",
        fileType: "PDF",
        reviewState: null,
        lastUpdated: "2026-07-16",
        createdAt: "2026-02-03",
      }),
      createDocumentRecord({
        documentType: "Audited Financial Statements",
        documentName: "Audited Financial Statements FY2025",
        category: "Financial Capacity",
        certificateNumber: "AUD/EBD/2025",
        issuingAuthority: "Eldov external auditors",
        issueDate: "2026-06-28",
        expiryDate: null,
        notes: "Finance asked legal to review disclosures before bid reuse.",
        fileName: "audited-financial-statements-fy2025.pdf",
        fileType: "PDF",
        reviewState: "Under Review",
        lastUpdated: "2026-07-26",
        createdAt: "2026-06-28",
      }),
      createDocumentRecord({
        documentType: "Bank Reference Letter",
        documentName: "Bank Reference Letter",
        category: "Financial Capacity",
        certificateNumber: "ZEN/BRL/2026/4937",
        issuingAuthority: "Zenith Bank Plc",
        issueDate: "2026-07-15",
        expiryDate: "2026-08-14",
        notes: "Most procuring entities expect a recently dated bank reference.",
        fileName: "zenith-bank-reference-letter-july-2026.pdf",
        fileType: "PDF",
        reviewState: null,
        lastUpdated: "2026-07-28",
        createdAt: "2026-07-15",
      }),
      createMissingDocumentRecord("Sworn Affidavit"),
      createDocumentRecord({
        documentType: "Company Profile",
        documentName: "Company Profile",
        category: "Corporate Registration",
        certificateNumber: "EBD/PROFILE/2026",
        issuingAuthority: "Eldov Procurement Team",
        issueDate: "2026-07-05",
        expiryDate: null,
        notes: "Current profile includes project sheets, leadership and services.",
        fileName: "eldov-company-profile-2026.pdf",
        fileType: "PDF",
        reviewState: null,
        lastUpdated: "2026-07-22",
        createdAt: "2026-07-05",
      }),
      createDocumentRecord({
        documentType: "Anti-Corruption Policy",
        documentName: "Anti-Corruption Policy",
        category: "Governance and Policies",
        certificateNumber: "EBD-GOV-ACP-2026",
        issuingAuthority: "Eldov Compliance Office",
        issueDate: "2026-02-10",
        expiryDate: null,
        notes: "Board-approved policy for public sector procurement submissions.",
        fileName: "anti-corruption-policy-2026.pdf",
        fileType: "PDF",
        reviewState: null,
        lastUpdated: "2026-07-11",
        createdAt: "2026-02-10",
      }),
      createDocumentRecord({
        documentType: "Professional Licences",
        documentName: "Professional Licences",
        category: "Professional Credentials",
        certificateNumber: "COREN/NSE/2026-PACK",
        issuingAuthority: "Relevant professional bodies",
        issueDate: "2026-03-01",
        expiryDate: "2026-12-31",
        notes:
          "Pack includes engineering registrations used for civil works tenders.",
        fileName: "professional-licences-2026.pdf",
        fileType: "PDF",
        reviewState: null,
        lastUpdated: "2026-07-15",
        createdAt: "2026-03-01",
      }),
      createDocumentRecord({
        documentType: "Insurance Certificate",
        documentName: "Insurance Certificate",
        category: "Insurance and Risk",
        certificateNumber: "LWA/GL/2026/8804",
        issuingAuthority: "Leadway Assurance",
        issueDate: "2026-01-01",
        expiryDate: "2026-10-01",
        notes: "General liability cover for bid eligibility and project works.",
        fileName: "general-liability-insurance-2026.pdf",
        fileType: "PDF",
        reviewState: null,
        lastUpdated: "2026-07-12",
        createdAt: "2026-01-01",
      }),
    ],
  }
}

function cloneDocument(
  document: ComplianceDocumentRecord
): ComplianceDocumentRecord {
  return { ...document }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isString(value: unknown): value is string {
  return typeof value === "string"
}

function isNullableString(value: unknown): value is string | null {
  return value === null || isString(value)
}

function isComplianceDocumentType(
  value: string
): value is ComplianceDocumentType {
  return (complianceDocumentTypes as readonly string[]).includes(value)
}

function isComplianceDocumentCategory(
  value: string
): value is ComplianceDocumentCategory {
  return (complianceDocumentCategories as readonly string[]).includes(value)
}

function isComplianceDocumentFileType(
  value: unknown
): value is ComplianceDocumentFileType | null {
  return value === null || value === "PDF" || value === "PNG" || value === "JPEG"
}

function isComplianceDocumentReviewState(
  value: unknown
): value is ComplianceDocumentReviewState {
  return value === null || value === "Under Review"
}

function isComplianceDocumentRecord(
  value: unknown
): value is ComplianceDocumentRecord {
  if (!isRecord(value)) {
    return false
  }

  return (
    isString(value.id) &&
    isString(value.documentType) &&
    isComplianceDocumentType(value.documentType) &&
    isString(value.documentName) &&
    isString(value.category) &&
    isComplianceDocumentCategory(value.category) &&
    isString(value.certificateNumber) &&
    isString(value.issuingAuthority) &&
    isNullableString(value.issueDate) &&
    isNullableString(value.expiryDate) &&
    isString(value.notes) &&
    isNullableString(value.fileName) &&
    isComplianceDocumentFileType(value.fileType) &&
    isComplianceDocumentReviewState(value.reviewState) &&
    isString(value.lastUpdated) &&
    isString(value.createdAt)
  )
}

function parseStoredState(value: string): DemoComplianceStoreState | null {
  try {
    const parsed: unknown = JSON.parse(value)

    if (!isRecord(parsed)) {
      return null
    }

    const documents = parsed.documents

    if (!Array.isArray(documents)) {
      return null
    }

    return normalizeState({
      version: 1,
      documents: documents.filter(isComplianceDocumentRecord).map(cloneDocument),
    })
  } catch {
    return null
  }
}

function normalizeState(
  state: DemoComplianceStoreState
): DemoComplianceStoreState {
  const documentsByType = new Map<
    ComplianceDocumentType,
    ComplianceDocumentRecord
  >()

  state.documents.forEach((document) => {
    if (!documentsByType.has(document.documentType)) {
      documentsByType.set(document.documentType, cloneDocument(document))
    }
  })

  const defaults = createDefaultDemoComplianceState()
  const defaultDocumentsByType = new Map(
    defaults.documents.map((document) => [document.documentType, document])
  )

  return {
    version: 1,
    documents: complianceDocumentTypes.map((documentType) => {
      const document = documentsByType.get(documentType)
      const fallback = defaultDocumentsByType.get(documentType)

      return cloneDocument(
        document ?? fallback ?? createMissingDocumentRecord(documentType)
      )
    }),
  }
}

function notifyListeners() {
  listeners.forEach((listener) => listener())
}

function persistState(state: DemoComplianceStoreState) {
  if (typeof window === "undefined") {
    return
  }

  try {
    window.localStorage.setItem(demoComplianceStoreKey, JSON.stringify(state))
    currentError = null
  } catch {
    currentError =
      "Compliance documents could not be saved in this browser session."
  }
}

function setState(
  updater: (state: DemoComplianceStoreState) => DemoComplianceStoreState
) {
  currentState = normalizeState(updater(currentState))
  persistState(currentState)
  notifyListeners()
}

function hydrateFromLocalStorage() {
  if (typeof window === "undefined") {
    return
  }

  const storedValue = window.localStorage.getItem(demoComplianceStoreKey)
  const storedState = storedValue ? parseStoredState(storedValue) : null
  const hydrationError =
    storedValue && !storedState
      ? "Stored compliance documents could not be read, so defaults were restored."
      : null

  currentError = hydrationError
  currentState = storedState ?? createDefaultDemoComplianceState()
  hydrated = true
  persistState(currentState)
  currentError = hydrationError
  notifyListeners()
}

function getSnapshot() {
  return currentState
}

function getServerSnapshot() {
  return currentState
}

function getHydratedSnapshot() {
  return hydrated
}

function getHydratedServerSnapshot() {
  return false
}

function getErrorSnapshot() {
  return currentError
}

function getErrorServerSnapshot() {
  return null
}

function subscribe(listener: StoreListener) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

function clearDocumentRecord(
  document: ComplianceDocumentRecord,
  lastUpdated: string
): ComplianceDocumentRecord {
  const metadata = complianceDocumentTypeMetadata[document.documentType]

  return {
    ...document,
    documentName: document.documentType,
    category: metadata.category,
    certificateNumber: "",
    issuingAuthority: metadata.issuingAuthority,
    issueDate: null,
    expiryDate: null,
    notes: "",
    fileName: null,
    fileType: null,
    reviewState: null,
    lastUpdated,
  }
}

function saveComplianceDocument(
  input: ComplianceDocumentInput
): ComplianceDocumentSaveResult {
  const lastUpdated = getDateInputValue(new Date())
  let savedDocument: ComplianceDocumentRecord | null = null
  let action: ComplianceDocumentSaveResult["action"] = "updated"

  setState((state) => {
    const existingDocument =
      state.documents.find((document) => document.id === input.documentId) ??
      state.documents.find(
        (document) => document.documentType === input.documentType
      )
    const nextDocument: ComplianceDocumentRecord = {
      ...(existingDocument ?? createMissingDocumentRecord(input.documentType)),
      id: createDocumentId(input.documentType),
      documentType: input.documentType,
      documentName: input.documentName,
      category: input.category,
      certificateNumber: input.certificateNumber,
      issuingAuthority: input.issuingAuthority,
      issueDate: input.issueDate,
      expiryDate: input.expiryDate,
      notes: input.notes,
      fileName: input.fileName,
      fileType: input.fileType,
      reviewState: existingDocument?.reviewState ?? null,
      lastUpdated,
      createdAt: existingDocument?.createdAt ?? lastUpdated,
    }

    savedDocument = nextDocument
    action = existingDocument ? "updated" : "created"

    const replacedDocumentIds = new Set(
      [nextDocument.id, input.documentId].filter((id): id is string =>
        Boolean(id)
      )
    )
    const remainingDocuments = state.documents.filter(
      (document) => !replacedDocumentIds.has(document.id)
    )

    return {
      ...state,
      documents: [nextDocument, ...remainingDocuments],
    }
  })

  return {
    document: savedDocument ?? createMissingDocumentRecord(input.documentType),
    action,
  }
}

function deleteComplianceDocument(documentId: string) {
  const lastUpdated = getDateInputValue(new Date())

  setState((state) => ({
    ...state,
    documents: state.documents.map((document) =>
      document.id === documentId
        ? clearDocumentRecord(document, lastUpdated)
        : document
    ),
  }))
}

export function useDemoComplianceStore() {
  const state = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  )
  const isHydrated = useSyncExternalStore(
    subscribe,
    getHydratedSnapshot,
    getHydratedServerSnapshot
  )
  const storageError = useSyncExternalStore(
    subscribe,
    getErrorSnapshot,
    getErrorServerSnapshot
  )

  useEffect(() => {
    hydrateFromLocalStorage()

    function handleStorage(event: StorageEvent) {
      if (event.key !== demoComplianceStoreKey || event.newValue === null) {
        return
      }

      const storedState = parseStoredState(event.newValue)

      if (!storedState) {
        currentError =
          "Stored compliance documents could not be read in another tab."
        notifyListeners()
        return
      }

      currentState = storedState
      hydrated = true
      currentError = null
      notifyListeners()
    }

    window.addEventListener("storage", handleStorage)

    return () => {
      window.removeEventListener("storage", handleStorage)
    }
  }, [])

  return {
    state,
    isHydrated,
    storageError,
    saveComplianceDocument,
    deleteComplianceDocument,
  }
}
