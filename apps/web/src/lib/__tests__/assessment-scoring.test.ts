import { describe, expect, it } from "vitest"

import {
  assessmentCategories,
  calculateAssessmentScore,
  calculateCategoryScore,
  getAssessmentRecommendation,
  getTaskCompletionPercentage,
  type ScoredAssessmentItem,
} from "@/lib/assessment-scoring"

function scoreAll(score: number): ScoredAssessmentItem[] {
  return assessmentCategories.map((category) => ({
    categoryId: category.id,
    score,
  }))
}

describe("assessment scoring", () => {
  it("scores a fully answered assessment at 100", () => {
    expect(calculateAssessmentScore(scoreAll(5))).toBe(100)
  })

  it("scores an empty assessment at 0", () => {
    expect(calculateAssessmentScore([])).toBe(0)
    expect(calculateAssessmentScore(scoreAll(0))).toBe(0)
  })

  it("weights categories by their configured weight", () => {
    const items = scoreAll(5).map((item) =>
      item.categoryId === "mandatory-eligibility"
        ? { ...item, score: 0 }
        : item
    )

    expect(calculateAssessmentScore(items)).toBe(86)
  })

  it("clamps out-of-range and invalid scores", () => {
    expect(
      calculateAssessmentScore([{ categoryId: "strategic-value", score: 99 }])
    ).toBe(6)
    expect(
      calculateAssessmentScore([
        { categoryId: "strategic-value", score: Number.NaN },
      ])
    ).toBe(0)
    expect(calculateCategoryScore(6)).toBe(100)
    expect(calculateCategoryScore(-2)).toBe(0)
    expect(calculateCategoryScore(2.5)).toBe(50)
  })

  it("uses the documented recommendation thresholds", () => {
    expect(getAssessmentRecommendation(75).label).toBe("Recommended to Bid")
    expect(getAssessmentRecommendation(74).label).toBe(
      "Management Review Required"
    )
    expect(getAssessmentRecommendation(50).label).toBe(
      "Management Review Required"
    )
    expect(getAssessmentRecommendation(49).label).toBe("Not Recommended")
  })

  it("calculates task completion percentages", () => {
    expect(getTaskCompletionPercentage([])).toBe(0)
    expect(
      getTaskCompletionPercentage([
        { status: "Completed" },
        { status: "In Progress" },
        { status: "Completed" },
        { status: "Blocked" },
      ])
    ).toBe(50)
  })
})
