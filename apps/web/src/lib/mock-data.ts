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
  "Qualification",
  "Compliance Pack",
  "Technical Review",
  "Pricing Review",
  "Awaiting Approval",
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
}

// Development note: mock data is temporary and centralized here until persistence, auth, and cloud services are added.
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
