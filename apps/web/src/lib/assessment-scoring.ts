/**
 * Pure assessment scoring rules.
 *
 * No React, browser or storage imports: this module can run in a component,
 * a test, a route handler or a scheduled job.
 */

export const assessmentCategoryIds = [
  "mandatory-eligibility",
  "similar-project-experience",
  "technical-capability",
  "staff-availability",
  "equipment-availability",
  "supplier-readiness",
  "financial-capacity",
  "deadline-feasibility",
  "expected-profitability",
  "operational-risk",
  "strategic-value",
] as const

export type AssessmentCategoryId = (typeof assessmentCategoryIds)[number]

export type AssessmentCategoryDefinition = {
  id: AssessmentCategoryId
  label: string
  weight: number
}

export const assessmentCategories = [
  { id: "mandatory-eligibility", label: "Mandatory eligibility", weight: 14 },
  {
    id: "similar-project-experience",
    label: "Similar project experience",
    weight: 10,
  },
  { id: "technical-capability", label: "Technical capability", weight: 10 },
  { id: "staff-availability", label: "Staff availability", weight: 8 },
  { id: "equipment-availability", label: "Equipment availability", weight: 8 },
  { id: "supplier-readiness", label: "Supplier readiness", weight: 8 },
  { id: "financial-capacity", label: "Financial capacity", weight: 12 },
  { id: "deadline-feasibility", label: "Deadline feasibility", weight: 10 },
  { id: "expected-profitability", label: "Expected profitability", weight: 8 },
  { id: "operational-risk", label: "Operational risk", weight: 6 },
  { id: "strategic-value", label: "Strategic value", weight: 6 },
] as const satisfies readonly AssessmentCategoryDefinition[]

export const assessmentScoreMinimum = 0
export const assessmentScoreMaximum = 5

export type ScoredAssessmentItem = {
  categoryId: AssessmentCategoryId
  score: number
}

export type AssessmentRecommendationTone = "success" | "warning" | "danger"

export type AssessmentRecommendation = {
  label: string
  tone: AssessmentRecommendationTone
  helper: string
}

export function clampAssessmentScore(score: number) {
  if (!Number.isFinite(score)) {
    return assessmentScoreMinimum
  }

  return Math.min(
    assessmentScoreMaximum,
    Math.max(assessmentScoreMinimum, score)
  )
}

export function calculateCategoryScore(score: number) {
  return Math.round(
    (clampAssessmentScore(score) / assessmentScoreMaximum) * 100
  )
}

/**
 * Weighted 0-100 score across every assessment category. Categories with no
 * saved item count as zero, which matches the stored assessment defaults.
 */
export function calculateAssessmentScore(
  items: readonly ScoredAssessmentItem[]
) {
  const totalWeight = assessmentCategories.reduce(
    (total, category) => total + category.weight,
    0
  )

  if (totalWeight === 0) {
    return 0
  }

  const scoreByCategoryId = new Map(
    items.map((item) => [item.categoryId, clampAssessmentScore(item.score)])
  )
  const weightedScore = assessmentCategories.reduce((total, category) => {
    const score = scoreByCategoryId.get(category.id) ?? 0

    return total + (score / assessmentScoreMaximum) * category.weight
  }, 0)

  return Math.round((weightedScore / totalWeight) * 100)
}

export function getAssessmentRecommendation(
  score: number
): AssessmentRecommendation {
  if (score >= 75) {
    return {
      label: "Recommended to Bid",
      tone: "success",
      helper:
        "Assessment indicates the opportunity is commercially and operationally viable.",
    }
  }

  if (score >= 50) {
    return {
      label: "Management Review Required",
      tone: "warning",
      helper:
        "Management should review blockers, risk appetite and resource trade-offs.",
    }
  }

  return {
    label: "Not Recommended",
    tone: "danger",
    helper:
      "Current evidence suggests the opportunity should not proceed without material changes.",
  }
}

export function getTaskCompletionPercentage(
  tasks: readonly { status: string }[]
) {
  if (tasks.length === 0) {
    return 0
  }

  const completed = tasks.filter((task) => task.status === "Completed").length

  return Math.round((completed / tasks.length) * 100)
}
