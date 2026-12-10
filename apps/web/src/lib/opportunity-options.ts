/**
 * Reference values shared by the demo store, the API contracts and the UI.
 *
 * This module contains plain constants and types only, so server route
 * handlers can import it without pulling in browser state.
 */

export const assessmentRiskLevels = [
  "Low",
  "Medium",
  "High",
  "Critical",
] as const

export type AssessmentRiskLevel = (typeof assessmentRiskLevels)[number]

export const assessmentItemStatuses = [
  "Not Started",
  "In Progress",
  "Completed",
] as const

export type AssessmentItemStatus = (typeof assessmentItemStatuses)[number]

export const managementDecisionStatuses = [
  "Undecided",
  "Pursue",
  "Hold",
  "Decline",
] as const

export type ManagementDecisionStatus =
  (typeof managementDecisionStatuses)[number]

export const bidTaskStatuses = [
  "Not Started",
  "In Progress",
  "Blocked",
  "Completed",
] as const

export type BidTaskStatus = (typeof bidTaskStatuses)[number]

export const bidTaskPriorities = [
  "Low",
  "Medium",
  "High",
  "Critical",
] as const

export type BidTaskPriority = (typeof bidTaskPriorities)[number]

export const bidTaskDepartments = [
  "Procurement",
  "Technical",
  "Finance",
  "Legal",
  "Executive",
  "Operations",
  "Supply Chain",
] as const

export type BidTaskDepartment = (typeof bidTaskDepartments)[number]
