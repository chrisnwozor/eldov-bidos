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

export type OpportunityStage =
  | "Qualification"
  | "Compliance Pack"
  | "Technical Review"
  | "Pricing Review"
  | "Awaiting Approval"
  | "Submitted"

export type Opportunity = {
  id: string
  reference: string
  title: string
  agency: string
  deadline: string
  stage: OpportunityStage
  readiness: number
  owner: string
  value: string
  location: string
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

// Development note: dashboard data is temporary and centralized here until real services exist.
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
    deadline: "2026-08-04",
    stage: "Technical Review",
    readiness: 78,
    owner: "Amina Okonkwo",
    value: "NGN 4.8B",
    location: "Lagos",
  },
  {
    id: "opp-fmh-cold-chain",
    reference: "FMOH/PHC/2026/089",
    title: "Solar-Powered Cold Chain Units for Primary Health Centres",
    agency: "Federal Ministry of Health and Social Welfare",
    deadline: "2026-08-06",
    stage: "Compliance Pack",
    readiness: 64,
    owner: "Tunde Bello",
    value: "NGN 1.2B",
    location: "Nationwide",
  },
  {
    id: "opp-npa-berth-security",
    reference: "NPA/SEC/2026/031",
    title: "Integrated Access Control Upgrade for Tin Can Island Berths",
    agency: "Nigerian Ports Authority",
    deadline: "2026-08-11",
    stage: "Pricing Review",
    readiness: 83,
    owner: "Chika Eze",
    value: "NGN 2.6B",
    location: "Lagos",
  },
  {
    id: "opp-rea-mini-grid",
    reference: "REA/GRID/2026/056",
    title: "Hybrid Solar Mini-Grid Deployment for Rural Markets",
    agency: "Rural Electrification Agency",
    deadline: "2026-08-15",
    stage: "Qualification",
    readiness: 52,
    owner: "Musa Danladi",
    value: "NGN 3.1B",
    location: "Niger, Kaduna",
  },
  {
    id: "opp-nitda-cyber-operations",
    reference: "NITDA/SOC/2026/022",
    title: "Managed Cybersecurity Operations Centre Services",
    agency: "National Information Technology Development Agency",
    deadline: "2026-08-19",
    stage: "Awaiting Approval",
    readiness: 91,
    owner: "Ifeoma Nwosu",
    value: "NGN 980M",
    location: "Abuja",
  },
  {
    id: "opp-fme-smart-classrooms",
    reference: "FME/EDTECH/2026/041",
    title: "Supply and Installation of Smart Classroom Kits",
    agency: "Federal Ministry of Education",
    deadline: "2026-08-22",
    stage: "Submitted",
    readiness: 100,
    owner: "Kelechi Udo",
    value: "NGN 1.7B",
    location: "South East",
  },
] as const satisfies readonly Opportunity[]

export const deadlineAttentionItems = [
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
  {
    id: "deadline-berth-security",
    title: "Operations inputs",
    description: "Site methodology and risk register are waiting on operations input.",
    opportunity: "Tin Can Island berth access control",
    dueDate: "2026-08-08",
    status: "Review",
    actionLabel: "Assign",
    tone: "review",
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
