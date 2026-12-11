export type MetricTone = "neutral" | "deadline" | "risk" | "approval"

export type DashboardMetric = {
  id:
    | "active-opportunities"
    | "due-this-week"
    | "compliance-issues"
    | "awaiting-approval"
  label: string
  value: number
  detail: string
  helper: string
  tone: MetricTone
}

export const opportunityStages = [
  "Intake",
  "Intake Review",
  "Assessment",
  "Preparation",
  "Qualification",
  "Compliance Pack",
  "Technical Review",
  "Pricing Review",
  "Awaiting Approval",
  "Ready to Submit",
  "On Hold",
  "Declined",
  "Submitted",
] as const

export type OpportunityStage = (typeof opportunityStages)[number]

export const procurementCategories = [
  "Unclassified",
  "Civil Works",
  "Consultancy Services",
  "Education Technology",
  "Healthcare Equipment",
  "ICT Services",
  "Logistics and Warehousing",
  "Power and Energy",
  "Security Systems",
  "Water Infrastructure",
] as const

export type ProcurementCategory = (typeof procurementCategories)[number]

export const opportunityOwners = [
  "Unassigned",
  "Amina Okonkwo",
  "Tunde Bello",
  "Chika Eze",
  "Musa Danladi",
  "Ifeoma Nwosu",
  "Kelechi Udo",
] as const

export type OpportunityOwner = (typeof opportunityOwners)[number]

export const tenderSources = [
  "BPP Procurement Portal",
  "Federal Tenders Journal",
  "Agency Website",
  "State Procurement Notice",
  "Partner Referral",
] as const

export type TenderSource = (typeof tenderSources)[number]

export const currencyCodes = ["NGN", "USD", "EUR", "GBP"] as const

export type CurrencyCode = (typeof currencyCodes)[number]

export const deadlineStatuses = [
  "Overdue",
  "Urgent",
  "This Week",
  "Upcoming",
  "Submitted",
] as const

export type DeadlineStatus = (typeof deadlineStatuses)[number]

export type Opportunity = {
  id: string
  reference: string
  title: string
  agency: string
  lotNumber?: string
  category: ProcurementCategory
  source: TenderSource
  publicationDate: string
  deadline?: string
  submittedAt?: string
  stage: OpportunityStage
  readiness: number
  owner: OpportunityOwner
  estimatedValue: number
  currency: CurrencyCode
  value: string
  location: string
  lastUpdated: string
  uploadedFileName?: string
  isTemporary?: boolean
  description: string
}

export type IntakeReviewDocument = {
  fileName: string
  fileType: string
  uploadSource: string
  uploadedDate: string
  previewPath: string
  pageCount: number
}

export type TenderLot = {
  id: string
  lotNumber: string
  projectTitle: string
  location: string
}

export type EligibilityRequirement = {
  id: string
  label: string
  mandatory: boolean
  notes: string
}

export type TenderIntakeReview = {
  opportunityId: string
  document: IntakeReviewDocument
  status: "In progress" | "Complete"
  stage: "Intake Review" | "Assessment"
  readiness: number
  completionPercentage: number
  tenderIdentity: {
    tenderTitle: string
    procuringAgency: string
    tenderReference: string
    procurementType: string
    source: string
  }
  importantDates: {
    publicationDate: string
    collectionDeadline: string
    submissionDeadline: string
    bidOpeningDate: string
  }
  projectInformation: {
    category: string
    description: string
    projectLocation: string
    estimatedValue: string
    currency: CurrencyCode
  }
  lots: TenderLot[]
  tenderCostsAndSecurity: {
    tenderDocumentFee: string
    bidSecurityRequired: boolean
    bidSecurityAmountOrPercentage: string
  }
  submissionInstructions: {
    submissionMethod: string
    submissionAddress: string
    numberOfEnvelopes: string
    numberOfHardCopies: string
    softCopyRequired: boolean
    packagingNotes: string
  }
  eligibilityRequirements: EligibilityRequirement[]
}

export type AttentionTone = "critical" | "warning" | "review"

export type AttentionItem = {
  id: string
  title: string
  description: string
  opportunity: string
  dueDate: string
  status: string
  actionLabel: string
  tone: AttentionTone
  /** Page that resolves the attention item. */
  href?: string
}

// Development note: mock data is temporary and centralized here until persistence, auth, and cloud services are added.
// Intake review values below are manually reviewed demo data from the bundled Rivers tender image.
// Persistence and AI/OCR extraction are intentionally deferred until later product work.
export const riversStateTenderOpportunityId =
  "opp-rivers-state-ministry-of-works-intake-review-demo"

export const riversStateTenderIntakeReview: TenderIntakeReview = {
  opportunityId: riversStateTenderOpportunityId,
  status: "In progress",
  stage: "Intake Review",
  readiness: 0,
  completionPercentage: 92,
  document: {
    fileName: "tender1.jpg",
    fileType: "JPEG image",
    uploadSource: "Local staff upload (temporary demo)",
    uploadedDate: "2026-07-30",
    previewPath: "/demo-documents/rivers-state-ministry-of-works-tender.jpg",
    pageCount: 1,
  },
  tenderIdentity: {
    tenderTitle:
      "Invitation to Prequalification/Technical and Commercial Tenders",
    procuringAgency: "Rivers State Ministry of Works",
    tenderReference: "RSMW/WORKS/2025/PREQ-DEMO",
    procurementType: "Prequalification / Technical and Commercial Tender",
    source: "State Procurement Notice",
  },
  importantDates: {
    publicationDate: "2025-03-21",
    collectionDeadline: "2025-04-03",
    submissionDeadline: "2025-04-04T12:00",
    bidOpeningDate: "2025-04-04T12:00",
  },
  projectInformation: {
    category: "Civil Works",
    description:
      "Rivers State Ministry of Works tender covering shoreline protection, reclamation, and Secretariat Complex renovation works across multiple lots.",
    projectLocation: "Port Harcourt and selected Rivers State communities",
    estimatedValue: "Not stated in reviewed notice",
    currency: "NGN",
  },
  lots: [
    {
      id: "lot-a",
      lotNumber: "A",
      projectTitle:
        "Construction of 4.8km Reinforced Concrete Shoreline Protection and Reclamation in Opobo/Nkoro L.G.A.",
      location: "Queenstown and Epellema-Iloma-Minima Communities",
    },
    {
      id: "lot-b1",
      lotNumber: "B1",
      projectTitle:
        "Construction of 2.5km Shoreline Protection and Reclamation in Ogba/Egbema/Ndoni L.G.A.",
      location: "Ndoni/Onukwu/Isiukwu/Ase-Azaga Communities",
    },
    {
      id: "lot-b2",
      lotNumber: "B2",
      projectTitle:
        "Construction of 2.5km Shoreline Protection and Reclamation in Ogba/Egbema/Ndoni L.G.A.",
      location: "Utuechi/Obiofu/Isala/Ani-Eze/Oduguri Communities",
    },
    {
      id: "lot-c",
      lotNumber: "C",
      projectTitle:
        "Renovation, Retrofitting and Furnishing of Rivers State Government Secretariat Complex",
      location: "Rivers State Government Secretariat, Port Harcourt",
    },
  ],
  tenderCostsAndSecurity: {
    tenderDocumentFee: "NGN 5,000,000",
    bidSecurityRequired: false,
    bidSecurityAmountOrPercentage: "Not stated in reviewed notice",
  },
  submissionInstructions: {
    submissionMethod: "Physical submission",
    submissionAddress:
      "Office of the Permanent Secretary, 5th Floor, Podium Block, State Secretariat Complex, Port Harcourt, Rivers State.",
    numberOfEnvelopes: "3",
    numberOfHardCopies: "Hard copies required; exact copy count not stated",
    softCopyRequired: true,
    packagingNotes:
      "Envelope 1: Pre-qualification/Technical/Financial Capability. Envelope 2: Commercial Priced Bid. Envelope 3: larger main envelope containing Envelopes 1 and 2, sealed and signed across seal points, with company name on the reverse side.",
  },
  eligibilityRequirements: [
    {
      id: "cac-registration",
      label: "CAC registration",
      mandatory: true,
      notes:
        "Include Certificate of Incorporation, Memorandum and Articles of Association, CAC Forms C07/C02 or CAC Form 1.1.",
    },
    {
      id: "tax-clearance",
      label: "Tax Clearance Certificate",
      mandatory: true,
      notes:
        "Provide evidence of payment of company tax and returns for the last three years.",
    },
    {
      id: "pencom-compliance",
      label: "PENCOM compliance",
      mandatory: true,
      notes: "Confirm current certificate before compliance pack assembly.",
    },
    {
      id: "itf-compliance",
      label: "ITF compliance",
      mandatory: true,
      notes: "Confirm current certificate before compliance pack assembly.",
    },
    {
      id: "nsitf-compliance",
      label: "NSITF compliance",
      mandatory: true,
      notes: "Confirm current certificate before compliance pack assembly.",
    },
    {
      id: "procurement-registration",
      label: "BPP or state procurement registration",
      mandatory: true,
      notes:
        "Tender references Rivers State Bureau on Public Procurement and Rivers State Contractors Registration Service.",
    },
    {
      id: "audited-financials",
      label: "Audited financial statements",
      mandatory: true,
      notes: "Provide latest audited financial returns or statements.",
    },
    {
      id: "bank-reference",
      label: "Bank reference",
      mandatory: true,
      notes: "Include a current bank reference letter.",
    },
    {
      id: "similar-projects",
      label: "Similar project evidence",
      mandatory: true,
      notes:
        "Include awards, job completion certificates and photographs for similar jobs executed in the past seven years.",
    },
    {
      id: "key-staff-cvs",
      label: "Key staff CVs",
      mandatory: true,
      notes:
        "Attach CVs with academic and professional certificates showing at least three years of employment with the firm.",
    },
    {
      id: "equipment-evidence",
      label: "Equipment evidence",
      mandatory: true,
      notes: "Provide proof of ownership or lease for plants and equipment.",
    },
    {
      id: "anti-corruption-policy",
      label: "Anti-corruption policy",
      mandatory: true,
      notes: "Tender asks for an anti-corruption policy.",
    },
    {
      id: "sworn-affidavit",
      label: "Sworn affidavit",
      mandatory: true,
      notes:
        "Add sworn affidavit to the checklist for Nigerian procurement due diligence.",
    },
  ],
}

export const tenderIntakeReviews = [
  riversStateTenderIntakeReview,
] as const satisfies readonly TenderIntakeReview[]

export function getTenderIntakeReviewByOpportunityId(opportunityId: string) {
  return tenderIntakeReviews.find(
    (review) => review.opportunityId === opportunityId
  )
}

export const dashboardMetrics = [
  {
    id: "active-opportunities",
    label: "Active Opportunities",
    value: 12,
    detail: "Across federal, state and agency tenders",
    helper: "+3 opened this month",
    tone: "neutral",
  },
  {
    id: "due-this-week",
    label: "Due This Week",
    value: 3,
    detail: "Submission packs requiring final checks",
    helper: "Earliest internal lock: 02 Aug",
    tone: "deadline",
  },
  {
    id: "compliance-issues",
    label: "Compliance Issues",
    value: 5,
    detail: "Missing, expiring or review-required documents",
    helper: "2 critical blockers",
    tone: "risk",
  },
  {
    id: "awaiting-approval",
    label: "Awaiting Approval",
    value: 2,
    detail: "Commercial decisions pending management sign-off",
    helper: "Management review queue",
    tone: "approval",
  },
] as const satisfies readonly DashboardMetric[]

export const activeOpportunities = [
  {
    id: riversStateTenderOpportunityId,
    reference: "RSMW/WORKS/2025/PREQ-DEMO",
    title: "Pending document review",
    agency: "Rivers State Ministry of Works",
    lotNumber: "Multiple lots",
    category: "Civil Works",
    source: "State Procurement Notice",
    publicationDate: "2025-03-21",
    deadline: "2025-04-04",
    stage: "Intake Review",
    readiness: 0,
    owner: "Unassigned",
    estimatedValue: 0,
    currency: "NGN",
    value: "Pending review",
    location: "Rivers State",
    lastUpdated: "2026-07-30",
    uploadedFileName: "tender1.jpg",
    isTemporary: true,
    description:
      "Temporary Rivers State tender upload awaiting manual intake review. Demo data only; persistence and AI extraction will be connected later.",
  },
  {
    id: "opp-lsw-bridge-access",
    reference: "LSMWI/BRG/2026/014",
    title: "Rehabilitation of Third Mainland Bridge Access Roads",
    agency: "Lagos State Ministry of Works and Infrastructure",
    lotNumber: "Lot 2",
    category: "Civil Works",
    source: "State Procurement Notice",
    publicationDate: "2026-07-05",
    deadline: "2026-08-04",
    stage: "Technical Review",
    readiness: 78,
    owner: "Amina Okonkwo",
    estimatedValue: 4800000000,
    currency: "NGN",
    value: "NGN 4.8B",
    location: "Lagos",
    lastUpdated: "2026-07-30",
    description:
      "Road rehabilitation, drainage remediation and traffic management works for access routes feeding Third Mainland Bridge.",
  },
  {
    id: "opp-fmh-cold-chain",
    reference: "FMOH/PHC/2026/089",
    title: "Solar-Powered Cold Chain Units for Primary Health Centres",
    agency: "Federal Ministry of Health and Social Welfare",
    lotNumber: "Lot 1",
    category: "Healthcare Equipment",
    source: "BPP Procurement Portal",
    publicationDate: "2026-07-09",
    deadline: "2026-08-06",
    stage: "Compliance Pack",
    readiness: 64,
    owner: "Tunde Bello",
    estimatedValue: 1200000000,
    currency: "NGN",
    value: "NGN 1.2B",
    location: "Nationwide",
    lastUpdated: "2026-07-29",
    description:
      "Supply, installation and commissioning of solar-powered cold chain storage units across selected primary health centres.",
  },
  {
    id: "opp-fct-waterworks",
    reference: "FCTA/WSD/2026/027",
    title: "Emergency Rehabilitation of Kubwa Waterworks Pumping Station",
    agency: "Federal Capital Territory Administration",
    category: "Water Infrastructure",
    source: "Agency Website",
    publicationDate: "2026-06-26",
    deadline: "2026-07-29",
    stage: "Compliance Pack",
    readiness: 47,
    owner: "Amina Okonkwo",
    estimatedValue: 740000000,
    currency: "NGN",
    value: "NGN 740M",
    location: "Abuja",
    lastUpdated: "2026-07-30",
    description:
      "Emergency works covering pumps, control panels, valves and operational testing for the Kubwa waterworks station.",
  },
  {
    id: "opp-nema-relief-warehousing",
    reference: "NEMA/LOG/2026/018",
    title: "Warehousing and Distribution Support for Flood Relief Materials",
    agency: "National Emergency Management Agency",
    lotNumber: "Lot 4",
    category: "Logistics and Warehousing",
    source: "Federal Tenders Journal",
    publicationDate: "2026-07-14",
    deadline: "2026-08-02",
    stage: "Technical Review",
    readiness: 70,
    owner: "Chika Eze",
    estimatedValue: 560000000,
    currency: "NGN",
    value: "NGN 560M",
    location: "North Central",
    lastUpdated: "2026-07-28",
    description:
      "Framework for temporary warehousing, inventory controls and last-mile distribution of relief materials during flood response.",
  },
  {
    id: "opp-npa-berth-security",
    reference: "NPA/SEC/2026/031",
    title: "Integrated Access Control Upgrade for Tin Can Island Berths",
    agency: "Nigerian Ports Authority",
    category: "Security Systems",
    source: "Agency Website",
    publicationDate: "2026-07-02",
    deadline: "2026-08-11",
    stage: "Pricing Review",
    readiness: 83,
    owner: "Chika Eze",
    estimatedValue: 2600000000,
    currency: "NGN",
    value: "NGN 2.6B",
    location: "Lagos",
    lastUpdated: "2026-07-27",
    description:
      "Access control hardware, surveillance integration and maintenance support for selected Tin Can Island port berths.",
  },
  {
    id: "opp-rea-mini-grid",
    reference: "REA/GRID/2026/056",
    title: "Hybrid Solar Mini-Grid Deployment for Rural Markets",
    agency: "Rural Electrification Agency",
    lotNumber: "Lot 3",
    category: "Power and Energy",
    source: "BPP Procurement Portal",
    publicationDate: "2026-07-18",
    deadline: "2026-08-15",
    stage: "Qualification",
    readiness: 52,
    owner: "Musa Danladi",
    estimatedValue: 3100000000,
    currency: "NGN",
    value: "NGN 3.1B",
    location: "Niger, Kaduna",
    lastUpdated: "2026-07-26",
    description:
      "Engineering, procurement and deployment of hybrid solar mini-grid systems for rural market clusters.",
  },
  {
    id: "opp-nitda-cyber-operations",
    reference: "NITDA/SOC/2026/022",
    title: "Managed Cybersecurity Operations Centre Services",
    agency: "National Information Technology Development Agency",
    category: "ICT Services",
    source: "Federal Tenders Journal",
    publicationDate: "2026-07-01",
    deadline: "2026-08-19",
    stage: "Awaiting Approval",
    readiness: 91,
    owner: "Ifeoma Nwosu",
    estimatedValue: 980000000,
    currency: "NGN",
    value: "NGN 980M",
    location: "Abuja",
    lastUpdated: "2026-07-25",
    description:
      "Managed SOC services, incident response retainer and reporting workflows for federal digital service operations.",
  },
  {
    id: "opp-fme-smart-classrooms",
    reference: "FME/EDTECH/2026/041",
    title: "Supply and Installation of Smart Classroom Kits",
    agency: "Federal Ministry of Education",
    lotNumber: "Lot 5",
    category: "Education Technology",
    source: "BPP Procurement Portal",
    publicationDate: "2026-06-21",
    deadline: "2026-07-18",
    submittedAt: "2026-07-16",
    stage: "Submitted",
    readiness: 100,
    owner: "Kelechi Udo",
    estimatedValue: 1700000000,
    currency: "NGN",
    value: "NGN 1.7B",
    location: "South East",
    lastUpdated: "2026-07-16",
    description:
      "Supply, installation and teacher onboarding support for smart classroom equipment in selected federal schools.",
  },
  {
    id: "opp-bpp-training-advisory",
    reference: "BPP/TRN/2026/012",
    title: "Procurement Audit and E-GP Training Advisory Services",
    agency: "Bureau of Public Procurement",
    category: "Consultancy Services",
    source: "Partner Referral",
    publicationDate: "2026-06-30",
    deadline: "2026-07-24",
    submittedAt: "2026-07-23",
    stage: "Submitted",
    readiness: 100,
    owner: "Ifeoma Nwosu",
    estimatedValue: 340000000,
    currency: "NGN",
    value: "NGN 340M",
    location: "Abuja",
    lastUpdated: "2026-07-23",
    description:
      "Consultancy services for procurement audit readiness, electronic procurement adoption and staff training.",
  },
  {
    id: "opp-kdsg-medical-supplies",
    reference: "KDSG/MOH/2026/066",
    title: "Framework Supply of Essential Medical Consumables",
    agency: "Kaduna State Ministry of Health",
    category: "Healthcare Equipment",
    source: "State Procurement Notice",
    publicationDate: "2026-07-25",
    deadline: "2026-09-05",
    stage: "Intake",
    readiness: 35,
    owner: "Tunde Bello",
    estimatedValue: 890000000,
    currency: "NGN",
    value: "NGN 890M",
    location: "Kaduna",
    lastUpdated: "2026-07-25",
    description:
      "Framework supply arrangement for essential medical consumables across primary and secondary health facilities.",
  },
] as const satisfies readonly Opportunity[]

export const deadlineAttentionItems = [
  {
    id: "deadline-waterworks",
    title: "Overdue compliance closure",
    description: "Tax clearance and pump OEM authorization are blocking the submission pack.",
    opportunity: "Kubwa Waterworks pumping station",
    dueDate: "2026-07-29",
    status: "Critical",
    actionLabel: "Resolve",
    tone: "critical",
  },
  {
    id: "deadline-cold-chain",
    title: "Technical schedule lock",
    description: "Manufacturer authorisations and delivery matrix need final alignment.",
    opportunity: "Solar-powered cold chain units",
    dueDate: "2026-08-02",
    status: "Critical",
    actionLabel: "Resolve",
    tone: "critical",
  },
  {
    id: "deadline-bridge-access",
    title: "Commercial approval",
    description: "Pricing workbook requires executive approval before upload.",
    opportunity: "Third Mainland Bridge access roads",
    dueDate: "2026-08-03",
    status: "Warning",
    actionLabel: "Review",
    tone: "warning",
  },
] as const satisfies readonly AttentionItem[]

export const complianceAttentionItems = [
  {
    id: "compliance-expiring-nsitf",
    title: "NSITF Compliance Certificate",
    description: "Renewal evidence should be uploaded before the active tender pack is frozen.",
    opportunity: "Third Mainland Bridge access roads",
    dueDate: "2026-08-12",
    status: "Expiring",
    actionLabel: "Upload",
    tone: "warning",
  },
  {
    id: "compliance-missing-pencom",
    title: "PENCOM Certificate",
    description: "Required for the healthcare equipment consortium submission.",
    opportunity: "Solar-powered cold chain units",
    dueDate: "2026-08-02",
    status: "Missing",
    actionLabel: "Request",
    tone: "critical",
  },
  {
    id: "compliance-review-financials",
    title: "Audited financial statements FY2025",
    description: "Legal review requested before attaching to the NPA security systems bid.",
    opportunity: "Tin Can Island berth access control",
    dueDate: "2026-08-07",
    status: "Review",
    actionLabel: "Open",
    tone: "review",
  },
] as const satisfies readonly AttentionItem[]
