"use client"

import { useEffect, useSyncExternalStore } from "react"

import type {
  CurrencyCode,
  EligibilityRequirement,
  Opportunity,
  ProcurementCategory,
  TenderIntakeReview,
  TenderLot,
  TenderSource,
} from "@/lib/mock-data"
import {
  activeOpportunities,
  currencyCodes,
  procurementCategories,
  riversStateTenderIntakeReview,
  riversStateTenderOpportunityId,
  tenderIntakeReviews,
  tenderSources,
} from "@/lib/mock-data"

const demoOpportunityStoreKey = "eldov-bidos-demo-opportunity-store-v1"

export type TenderIntakeReviewDraftValues = {
  tenderTitle: string
  procuringAgency: string
  tenderReference: string
  procurementType: string
  source: string
  publicationDate: string
  collectionDeadline: string
  submissionDeadline: string
  bidOpeningDate: string
  category: string
  description: string
  projectLocation: string
  estimatedValue: string
  currency: CurrencyCode
  lots: TenderLot[]
  tenderDocumentFee: string
  bidSecurityRequired: boolean
  bidSecurityAmountOrPercentage: string
  submissionMethod: string
  submissionAddress: string
  numberOfEnvelopes: string
  numberOfHardCopies: string
  softCopyRequired: boolean
  packagingNotes: string
  eligibilityRequirements: EligibilityRequirement[]
}

export type DemoTenderUploadInput = {
  source: TenderSource
  fileName: string
}

export type DemoOpportunityStoreState = {
  version: 1
  opportunities: Opportunity[]
  intakeReviews: TenderIntakeReview[]
  complianceReviews: OpportunityComplianceReviewRecord[]
}

export type DemoOpportunityUpdateResult = {
  lastUpdated: string
}

export const complianceMatchStatuses = [
  "Satisfied",
  "Missing",
  "Expired",
  "Expiring Soon",
  "Needs Review",
  "Not Applicable",
] as const

export type ComplianceMatchStatus = (typeof complianceMatchStatuses)[number]

export type ComplianceReviewStatus = "In progress" | "Complete"

export type ComplianceRequirementReviewOverride = {
  requirementId: string
  selectedDocumentId: string | null
  linkedDocumentId: string | null
  statusOverride: "Not Applicable" | null
  notApplicableReason: string
  notes: string
  updatedAt: string
}

export type OpportunityComplianceReviewRecord = {
  opportunityId: string
  status: ComplianceReviewStatus
  completedAt: string | null
  lastUpdated: string
  requirementOverrides: ComplianceRequirementReviewOverride[]
}

export type ComplianceRequirementReviewUpdate = {
  requirementId: string
  selectedDocumentId?: string | null
  linkedDocumentId?: string | null
  statusOverride?: "Not Applicable" | null
  notApplicableReason?: string
  notes?: string
}

type StoreListener = () => void

const listeners = new Set<StoreListener>()
let currentState = createDefaultDemoOpportunityState()
let hydrated = false

function getDateInputValue(date: Date) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, "0")
  const day = `${date.getDate()}`.padStart(2, "0")

  return `${year}-${month}-${day}`
}

function cloneOpportunity(opportunity: Opportunity): Opportunity {
  return { ...opportunity }
}

function cloneTenderIntakeReview(
  review: TenderIntakeReview
): TenderIntakeReview {
  return {
    ...review,
    document: { ...review.document },
    tenderIdentity: { ...review.tenderIdentity },
    importantDates: { ...review.importantDates },
    projectInformation: { ...review.projectInformation },
    lots: review.lots.map((lot) => ({ ...lot })),
    tenderCostsAndSecurity: { ...review.tenderCostsAndSecurity },
    submissionInstructions: { ...review.submissionInstructions },
    eligibilityRequirements: review.eligibilityRequirements.map(
      (requirement) => ({ ...requirement })
    ),
  }
}

function cloneComplianceRequirementReviewOverride(
  override: ComplianceRequirementReviewOverride
): ComplianceRequirementReviewOverride {
  return { ...override }
}

function cloneOpportunityComplianceReview(
  review: OpportunityComplianceReviewRecord
): OpportunityComplianceReviewRecord {
  return {
    ...review,
    requirementOverrides: review.requirementOverrides.map(
      cloneComplianceRequirementReviewOverride
    ),
  }
}

function createDefaultDemoOpportunityState(): DemoOpportunityStoreState {
  return {
    version: 1,
    opportunities: activeOpportunities.map(cloneOpportunity),
    intakeReviews: tenderIntakeReviews.map(cloneTenderIntakeReview),
    complianceReviews: [],
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isString(value: unknown): value is string {
  return typeof value === "string"
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value)
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === "boolean"
}

function isProcurementCategory(value: string): value is ProcurementCategory {
  return (procurementCategories as readonly string[]).includes(value)
}

function isTenderSource(value: string): value is TenderSource {
  return (tenderSources as readonly string[]).includes(value)
}

function isCurrencyCode(value: string): value is CurrencyCode {
  return (currencyCodes as readonly string[]).includes(value)
}

function isOpportunity(value: unknown): value is Opportunity {
  if (!isRecord(value)) {
    return false
  }

  return (
    isString(value.id) &&
    isString(value.reference) &&
    isString(value.title) &&
    isString(value.agency) &&
    isString(value.category) &&
    isProcurementCategory(value.category) &&
    isString(value.source) &&
    isTenderSource(value.source) &&
    isString(value.publicationDate) &&
    isString(value.stage) &&
    isNumber(value.readiness) &&
    isString(value.owner) &&
    isNumber(value.estimatedValue) &&
    isString(value.currency) &&
    isCurrencyCode(value.currency) &&
    isString(value.value) &&
    isString(value.location) &&
    isString(value.lastUpdated) &&
    isString(value.description)
  )
}

function isTenderLot(value: unknown): value is TenderLot {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.lotNumber) &&
    isString(value.projectTitle) &&
    isString(value.location)
  )
}

function isEligibilityRequirement(
  value: unknown
): value is EligibilityRequirement {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.label) &&
    isBoolean(value.mandatory) &&
    isString(value.notes)
  )
}

function isTenderIntakeReview(value: unknown): value is TenderIntakeReview {
  if (!isRecord(value)) {
    return false
  }

  const document = value.document
  const tenderIdentity = value.tenderIdentity
  const importantDates = value.importantDates
  const projectInformation = value.projectInformation
  const tenderCostsAndSecurity = value.tenderCostsAndSecurity
  const submissionInstructions = value.submissionInstructions
  const lots = value.lots
  const eligibilityRequirements = value.eligibilityRequirements

  return (
    isString(value.opportunityId) &&
    (value.status === "In progress" || value.status === "Complete") &&
    (value.stage === "Intake Review" || value.stage === "Assessment") &&
    isNumber(value.readiness) &&
    isNumber(value.completionPercentage) &&
    isRecord(document) &&
    isString(document.fileName) &&
    isString(document.fileType) &&
    isString(document.uploadSource) &&
    isString(document.uploadedDate) &&
    isString(document.previewPath) &&
    isNumber(document.pageCount) &&
    isRecord(tenderIdentity) &&
    isString(tenderIdentity.tenderTitle) &&
    isString(tenderIdentity.procuringAgency) &&
    isString(tenderIdentity.tenderReference) &&
    isString(tenderIdentity.procurementType) &&
    isString(tenderIdentity.source) &&
    isRecord(importantDates) &&
    isString(importantDates.publicationDate) &&
    isString(importantDates.collectionDeadline) &&
    isString(importantDates.submissionDeadline) &&
    isString(importantDates.bidOpeningDate) &&
    isRecord(projectInformation) &&
    isString(projectInformation.category) &&
    isString(projectInformation.description) &&
    isString(projectInformation.projectLocation) &&
    isString(projectInformation.estimatedValue) &&
    isString(projectInformation.currency) &&
    isCurrencyCode(projectInformation.currency) &&
    Array.isArray(lots) &&
    lots.every(isTenderLot) &&
    isRecord(tenderCostsAndSecurity) &&
    isString(tenderCostsAndSecurity.tenderDocumentFee) &&
    isBoolean(tenderCostsAndSecurity.bidSecurityRequired) &&
    isString(tenderCostsAndSecurity.bidSecurityAmountOrPercentage) &&
    isRecord(submissionInstructions) &&
    isString(submissionInstructions.submissionMethod) &&
    isString(submissionInstructions.submissionAddress) &&
    isString(submissionInstructions.numberOfEnvelopes) &&
    isString(submissionInstructions.numberOfHardCopies) &&
    isBoolean(submissionInstructions.softCopyRequired) &&
    isString(submissionInstructions.packagingNotes) &&
    Array.isArray(eligibilityRequirements) &&
    eligibilityRequirements.every(isEligibilityRequirement)
  )
}

function isComplianceReviewStatus(
  value: unknown
): value is ComplianceReviewStatus {
  return value === "In progress" || value === "Complete"
}

function isComplianceStatusOverride(
  value: unknown
): value is ComplianceRequirementReviewOverride["statusOverride"] {
  return value === null || value === "Not Applicable"
}

function isComplianceRequirementReviewOverride(
  value: unknown
): value is ComplianceRequirementReviewOverride {
  return (
    isRecord(value) &&
    isString(value.requirementId) &&
    (value.selectedDocumentId === null || isString(value.selectedDocumentId)) &&
    (value.linkedDocumentId === null || isString(value.linkedDocumentId)) &&
    isComplianceStatusOverride(value.statusOverride) &&
    isString(value.notApplicableReason) &&
    isString(value.notes) &&
    isString(value.updatedAt)
  )
}

function isOpportunityComplianceReviewRecord(
  value: unknown
): value is OpportunityComplianceReviewRecord {
  return (
    isRecord(value) &&
    isString(value.opportunityId) &&
    isComplianceReviewStatus(value.status) &&
    (value.completedAt === null || isString(value.completedAt)) &&
    isString(value.lastUpdated) &&
    Array.isArray(value.requirementOverrides) &&
    value.requirementOverrides.every(isComplianceRequirementReviewOverride)
  )
}

function parseStoredState(value: string): DemoOpportunityStoreState | null {
  try {
    const parsed: unknown = JSON.parse(value)

    if (!isRecord(parsed)) {
      return null
    }

    const opportunities = parsed.opportunities
    const intakeReviews = parsed.intakeReviews
    const complianceReviews = parsed.complianceReviews

    if (!Array.isArray(opportunities) || !Array.isArray(intakeReviews)) {
      return null
    }

    return normalizeState({
      version: 1,
      opportunities: opportunities.filter(isOpportunity).map(cloneOpportunity),
      intakeReviews: intakeReviews
        .filter(isTenderIntakeReview)
        .map(cloneTenderIntakeReview),
      complianceReviews: Array.isArray(complianceReviews)
        ? complianceReviews
            .filter(isOpportunityComplianceReviewRecord)
            .map(cloneOpportunityComplianceReview)
        : [],
    })
  } catch {
    return null
  }
}

function normalizeState(
  state: DemoOpportunityStoreState
): DemoOpportunityStoreState {
  const defaults = createDefaultDemoOpportunityState()
  const opportunityIds = new Set(state.opportunities.map((item) => item.id))
  const reviewIds = new Set(state.intakeReviews.map((item) => item.opportunityId))
  const complianceReviewByOpportunityId = new Map<
    string,
    OpportunityComplianceReviewRecord
  >()

  state.complianceReviews.forEach((review) => {
    if (!complianceReviewByOpportunityId.has(review.opportunityId)) {
      complianceReviewByOpportunityId.set(
        review.opportunityId,
        cloneOpportunityComplianceReview(review)
      )
    }
  })

  return {
    version: 1,
    opportunities: [
      ...state.opportunities.map(cloneOpportunity),
      ...defaults.opportunities
        .filter((opportunity) => !opportunityIds.has(opportunity.id))
        .map(cloneOpportunity),
    ],
    intakeReviews: [
      ...state.intakeReviews.map(cloneTenderIntakeReview),
      ...defaults.intakeReviews
        .filter((review) => !reviewIds.has(review.opportunityId))
        .map(cloneTenderIntakeReview),
    ],
    complianceReviews: Array.from(complianceReviewByOpportunityId.values()),
  }
}

function notifyListeners() {
  listeners.forEach((listener) => listener())
}

function persistState(state: DemoOpportunityStoreState) {
  if (typeof window === "undefined") {
    return
  }

  window.localStorage.setItem(demoOpportunityStoreKey, JSON.stringify(state))
}

function setState(
  updater: (
    state: DemoOpportunityStoreState
  ) => DemoOpportunityStoreState
) {
  currentState = normalizeState(updater(currentState))
  persistState(currentState)
  notifyListeners()
}

function hydrateFromLocalStorage() {
  if (typeof window === "undefined") {
    return
  }

  const storedValue = window.localStorage.getItem(demoOpportunityStoreKey)
  const storedState = storedValue ? parseStoredState(storedValue) : null

  currentState = storedState ?? createDefaultDemoOpportunityState()
  hydrated = true
  persistState(currentState)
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

function subscribe(listener: StoreListener) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

function upsertOpportunity(opportunity: Opportunity, prepend = true) {
  setState((state) => {
    const nextOpportunity = cloneOpportunity(opportunity)
    const remaining = state.opportunities.filter(
      (item) => item.id !== nextOpportunity.id
    )

    return {
      ...state,
      opportunities: prepend
        ? [nextOpportunity, ...remaining]
        : [...remaining, nextOpportunity],
    }
  })
}

function upsertIntakeReview(review: TenderIntakeReview) {
  setState((state) => {
    const nextReview = cloneTenderIntakeReview(review)

    return {
      ...state,
      intakeReviews: [
        nextReview,
        ...state.intakeReviews.filter(
          (item) => item.opportunityId !== nextReview.opportunityId
        ),
      ],
    }
  })
}

function archiveOpportunity(opportunityId: string) {
  setState((state) => ({
    ...state,
    opportunities: state.opportunities.filter(
      (opportunity) => opportunity.id !== opportunityId
    ),
    complianceReviews: state.complianceReviews.filter(
      (review) => review.opportunityId !== opportunityId
    ),
  }))
}

function getSubmissionDeadlineDate(value: string) {
  return value.includes("T") ? value.split("T")[0] : value
}

function getProcurementCategory(value: string): ProcurementCategory {
  return isProcurementCategory(value) ? value : "Unclassified"
}

function getTenderSource(value: string): TenderSource {
  return isTenderSource(value) ? value : "State Procurement Notice"
}

function getCurrencyCode(value: string): CurrencyCode {
  return isCurrencyCode(value) ? value : "NGN"
}

function getNumericEstimatedValue(value: string) {
  const normalizedValue = Number(value.replace(/[^0-9.]/g, ""))

  return Number.isFinite(normalizedValue) ? normalizedValue : 0
}

function getOpportunityValueLabel(value: string, currency: CurrencyCode) {
  const trimmedValue = value.trim()

  if (trimmedValue.length === 0) {
    return "Pending review"
  }

  const numericValue = getNumericEstimatedValue(trimmedValue)

  if (numericValue > 0 && /^\d+(\.\d+)?$/.test(trimmedValue)) {
    return `${currency} ${numericValue.toLocaleString("en-NG")}`
  }

  return trimmedValue
}

function getExistingReview(
  state: DemoOpportunityStoreState,
  opportunityId: string
) {
  return (
    state.intakeReviews.find((review) => review.opportunityId === opportunityId) ??
    cloneTenderIntakeReview(riversStateTenderIntakeReview)
  )
}

function createDefaultComplianceReview(
  opportunityId: string,
  lastUpdated: string
): OpportunityComplianceReviewRecord {
  return {
    opportunityId,
    status: "In progress",
    completedAt: null,
    lastUpdated,
    requirementOverrides: [],
  }
}

function getExistingComplianceReview(
  state: DemoOpportunityStoreState,
  opportunityId: string,
  lastUpdated: string
) {
  return (
    state.complianceReviews.find(
      (review) => review.opportunityId === opportunityId
    ) ?? createDefaultComplianceReview(opportunityId, lastUpdated)
  )
}

function getExistingRequirementOverride(
  review: OpportunityComplianceReviewRecord,
  requirementId: string,
  updatedAt: string
): ComplianceRequirementReviewOverride {
  return (
    review.requirementOverrides.find(
      (override) => override.requirementId === requirementId
    ) ?? {
      requirementId,
      selectedDocumentId: null,
      linkedDocumentId: null,
      statusOverride: null,
      notApplicableReason: "",
      notes: "",
      updatedAt,
    }
  )
}

function upsertComplianceReviewRecord(
  reviews: readonly OpportunityComplianceReviewRecord[],
  review: OpportunityComplianceReviewRecord
) {
  return [
    cloneOpportunityComplianceReview(review),
    ...reviews.filter((item) => item.opportunityId !== review.opportunityId),
  ]
}

function createReviewFromValues({
  baseReview,
  values,
  status,
  stage,
  readiness,
  completionPercentage,
}: {
  baseReview: TenderIntakeReview
  values: TenderIntakeReviewDraftValues
  status: TenderIntakeReview["status"]
  stage: TenderIntakeReview["stage"]
  readiness: number
  completionPercentage: number
}): TenderIntakeReview {
  return {
    ...cloneTenderIntakeReview(baseReview),
    status,
    stage,
    readiness,
    completionPercentage,
    tenderIdentity: {
      tenderTitle: values.tenderTitle.trim(),
      procuringAgency: values.procuringAgency.trim(),
      tenderReference: values.tenderReference.trim(),
      procurementType: values.procurementType.trim(),
      source: values.source.trim(),
    },
    importantDates: {
      publicationDate: values.publicationDate,
      collectionDeadline: values.collectionDeadline,
      submissionDeadline: values.submissionDeadline,
      bidOpeningDate: values.bidOpeningDate,
    },
    projectInformation: {
      category: values.category.trim(),
      description: values.description.trim(),
      projectLocation: values.projectLocation.trim(),
      estimatedValue: values.estimatedValue.trim(),
      currency: values.currency,
    },
    lots: values.lots.map((lot) => ({ ...lot })),
    tenderCostsAndSecurity: {
      tenderDocumentFee: values.tenderDocumentFee.trim(),
      bidSecurityRequired: values.bidSecurityRequired,
      bidSecurityAmountOrPercentage:
        values.bidSecurityAmountOrPercentage.trim(),
    },
    submissionInstructions: {
      submissionMethod: values.submissionMethod.trim(),
      submissionAddress: values.submissionAddress.trim(),
      numberOfEnvelopes: values.numberOfEnvelopes.trim(),
      numberOfHardCopies: values.numberOfHardCopies.trim(),
      softCopyRequired: values.softCopyRequired,
      packagingNotes: values.packagingNotes.trim(),
    },
    eligibilityRequirements: values.eligibilityRequirements.map(
      (requirement) => ({ ...requirement })
    ),
  }
}

function updateOpportunityFromReviewValues({
  opportunity,
  values,
  lastUpdated,
  complete,
}: {
  opportunity: Opportunity
  values: TenderIntakeReviewDraftValues
  lastUpdated: string
  complete: boolean
}): Opportunity {
  const currency = getCurrencyCode(values.currency)

  return {
    ...opportunity,
    reference: values.tenderReference.trim() || opportunity.reference,
    title: values.tenderTitle.trim() || opportunity.title,
    agency: values.procuringAgency.trim() || opportunity.agency,
    category: getProcurementCategory(values.category),
    source: getTenderSource(values.source),
    publicationDate: values.publicationDate || opportunity.publicationDate,
    deadline:
      getSubmissionDeadlineDate(values.submissionDeadline) ||
      opportunity.deadline,
    stage: complete ? "Assessment" : opportunity.stage,
    readiness: complete ? 20 : opportunity.readiness,
    currency,
    estimatedValue: getNumericEstimatedValue(values.estimatedValue),
    value: getOpportunityValueLabel(values.estimatedValue, currency),
    location: values.projectLocation.trim() || opportunity.location,
    lastUpdated,
    description: values.description.trim() || opportunity.description,
    isTemporary: complete ? false : opportunity.isTemporary,
  }
}

function saveIntakeReviewDraft(
  opportunityId: string,
  values: TenderIntakeReviewDraftValues,
  completionPercentage: number
): DemoOpportunityUpdateResult {
  const lastUpdated = getDateInputValue(new Date())

  setState((state) => {
    const review = getExistingReview(state, opportunityId)
    const nextReview = createReviewFromValues({
      baseReview: review,
      values,
      status: review.status,
      stage: review.stage,
      readiness: review.readiness,
      completionPercentage,
    })

    return {
      ...state,
      intakeReviews: [
        nextReview,
        ...state.intakeReviews.filter(
          (item) => item.opportunityId !== opportunityId
        ),
      ],
      opportunities: state.opportunities.map((opportunity) =>
        opportunity.id === opportunityId
          ? updateOpportunityFromReviewValues({
              opportunity,
              values,
              lastUpdated,
              complete: false,
            })
          : opportunity
      ),
    }
  })

  return { lastUpdated }
}

function completeIntakeReview(
  opportunityId: string,
  values: TenderIntakeReviewDraftValues
): DemoOpportunityUpdateResult {
  const lastUpdated = getDateInputValue(new Date())

  setState((state) => {
    const review = getExistingReview(state, opportunityId)
    const nextReview = createReviewFromValues({
      baseReview: review,
      values,
      status: "Complete",
      stage: "Assessment",
      readiness: 20,
      completionPercentage: 100,
    })

    return {
      ...state,
      intakeReviews: [
        nextReview,
        ...state.intakeReviews.filter(
          (item) => item.opportunityId !== opportunityId
        ),
      ],
      opportunities: state.opportunities.map((opportunity) =>
        opportunity.id === opportunityId
          ? updateOpportunityFromReviewValues({
              opportunity,
              values,
              lastUpdated,
              complete: true,
            })
          : opportunity
      ),
    }
  })

  return { lastUpdated }
}

function saveComplianceRequirementReview(
  opportunityId: string,
  update: ComplianceRequirementReviewUpdate
): DemoOpportunityUpdateResult {
  const lastUpdated = getDateInputValue(new Date())

  setState((state) => {
    const review = getExistingComplianceReview(state, opportunityId, lastUpdated)
    const existingOverride = getExistingRequirementOverride(
      review,
      update.requirementId,
      lastUpdated
    )
    const nextOverride: ComplianceRequirementReviewOverride = {
      ...existingOverride,
      selectedDocumentId:
        update.selectedDocumentId === undefined
          ? existingOverride.selectedDocumentId
          : update.selectedDocumentId,
      linkedDocumentId:
        update.linkedDocumentId === undefined
          ? existingOverride.linkedDocumentId
          : update.linkedDocumentId,
      statusOverride:
        update.statusOverride === undefined
          ? existingOverride.statusOverride
          : update.statusOverride,
      notApplicableReason:
        update.notApplicableReason === undefined
          ? existingOverride.notApplicableReason
          : update.notApplicableReason,
      notes: update.notes === undefined ? existingOverride.notes : update.notes,
      updatedAt: lastUpdated,
    }
    const nextReview: OpportunityComplianceReviewRecord = {
      ...cloneOpportunityComplianceReview(review),
      status: review.status === "Complete" ? "Complete" : "In progress",
      lastUpdated,
      requirementOverrides: [
        nextOverride,
        ...review.requirementOverrides.filter(
          (override) => override.requirementId !== update.requirementId
        ),
      ],
    }

    return {
      ...state,
      complianceReviews: upsertComplianceReviewRecord(
        state.complianceReviews,
        nextReview
      ),
    }
  })

  return { lastUpdated }
}

function completeComplianceReview(
  opportunityId: string
): DemoOpportunityUpdateResult {
  const lastUpdated = getDateInputValue(new Date())

  setState((state) => {
    const review = getExistingComplianceReview(state, opportunityId, lastUpdated)
    const nextReview: OpportunityComplianceReviewRecord = {
      ...cloneOpportunityComplianceReview(review),
      status: "Complete",
      completedAt: lastUpdated,
      lastUpdated,
    }

    return {
      ...state,
      complianceReviews: upsertComplianceReviewRecord(
        state.complianceReviews,
        nextReview
      ),
      opportunities: state.opportunities.map((opportunity) =>
        opportunity.id === opportunityId
          ? {
              ...opportunity,
              readiness: 40,
              lastUpdated,
            }
          : opportunity
      ),
    }
  })

  return { lastUpdated }
}

function stageDemoTenderUpload(upload: DemoTenderUploadInput) {
  const uploadedDate = getDateInputValue(new Date())
  const opportunity: Opportunity = {
    id: riversStateTenderOpportunityId,
    reference: "RSMW/WORKS/2025/PREQ-DEMO",
    title: "Pending document review",
    agency: "Rivers State Ministry of Works",
    lotNumber: "Multiple lots",
    category: "Civil Works",
    source: upload.source,
    publicationDate: "2025-03-21",
    deadline: "2025-04-04",
    stage: "Intake Review",
    readiness: 0,
    owner: "Unassigned",
    estimatedValue: 0,
    currency: "NGN",
    value: "Pending",
    location: "Rivers State",
    lastUpdated: uploadedDate,
    uploadedFileName: upload.fileName,
    isTemporary: true,
    description:
      "Temporary Rivers State tender upload awaiting manual intake review. Demo data only; persistence and AI extraction will be connected later.",
  }
  const review: TenderIntakeReview = {
    ...cloneTenderIntakeReview(riversStateTenderIntakeReview),
    status: "In progress",
    stage: "Intake Review",
    readiness: 0,
    completionPercentage: 92,
    document: {
      ...riversStateTenderIntakeReview.document,
      fileName: upload.fileName,
      uploadSource: upload.source,
      uploadedDate,
    },
  }

  setState((state) => ({
    ...state,
    opportunities: [
      opportunity,
      ...state.opportunities.filter(
        (item) => item.id !== riversStateTenderOpportunityId
      ),
    ],
    intakeReviews: [
      review,
      ...state.intakeReviews.filter(
        (item) => item.opportunityId !== riversStateTenderOpportunityId
      ),
    ],
  }))
}

export function useDemoOpportunityStore() {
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

  useEffect(() => {
    hydrateFromLocalStorage()

    function handleStorage(event: StorageEvent) {
      if (event.key !== demoOpportunityStoreKey || event.newValue === null) {
        return
      }

      const storedState = parseStoredState(event.newValue)

      if (!storedState) {
        return
      }

      currentState = storedState
      hydrated = true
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
    upsertOpportunity,
    upsertIntakeReview,
    archiveOpportunity,
    saveIntakeReviewDraft,
    completeIntakeReview,
    saveComplianceRequirementReview,
    completeComplianceReview,
    stageDemoTenderUpload,
  }
}
