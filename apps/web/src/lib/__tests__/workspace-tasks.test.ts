import { describe, expect, it } from "vitest"

import type { OpportunityAssessmentRecord } from "@/lib/data/domain"
import type { OpportunityWorkflowState } from "@/lib/data/repository"
import type { Opportunity } from "@/lib/mock-data"
import {
  collectWorkspaceTasks,
  filterWorkspaceTasks,
  getDefaultWorkspaceTaskFilters,
  getTaskDueHelper,
  getTaskToggleUpdate,
  getWorkspaceTaskSummary,
  hasActiveWorkspaceTaskFilters,
  sortWorkspaceTasksByDueDate,
} from "@/lib/workspace-tasks"

const today = new Date("2026-08-15T00:00:00")

function createOpportunity(
  id: string,
  title: string,
  overrides: Partial<Opportunity> = {}
): Opportunity {
  return {
    id,
    reference: "TEST/2026/001",
    title,
    agency: "Test Ministry",
    category: "Civil Works",
    source: "BPP Procurement Portal",
    publicationDate: "2026-07-01",
    deadline: "2026-09-01",
    stage: "Preparation",
    readiness: 50,
    owner: "Amina Okonkwo",
    estimatedValue: 1000000,
    currency: "NGN",
    value: "NGN 1M",
    location: "Abuja",
    lastUpdated: "2026-08-01",
    description: "Test opportunity.",
    ...overrides,
  }
}

function createAssessment(
  opportunityId: string,
  tasks: OpportunityAssessmentRecord["tasks"]
): OpportunityAssessmentRecord {
  return {
    opportunityId,
    lastUpdated: "2026-08-01",
    items: [],
    decision: {
      status: "Undecided",
      reason: "",
      decisionMaker: "",
      decisionDate: "",
    },
    tasks,
  }
}

const workflowState: OpportunityWorkflowState = {
  version: 1,
  opportunities: [
    createOpportunity("opp-bridge", "Bridge access roads"),
    createOpportunity("opp-cold-chain", "Cold chain units"),
  ],
  archivedOpportunities: [],
  intakeReviews: [],
  complianceReviews: [],
  assessments: [
    createAssessment("opp-bridge", [
      {
        id: "task-drainage",
        title: "Confirm drainage scope",
        description: "Check the bill of quantities.",
        owner: "Amina Okonkwo",
        department: "Technical",
        dueDate: "2026-08-10",
        priority: "High",
        relatedRequirement: "Technical Capacity",
        status: "In Progress",
        createdAt: "2026-08-01",
        updatedAt: "2026-08-01",
      },
      {
        id: "task-pricing",
        title: "Submit pricing workbook",
        description: "Share the final workbook.",
        owner: "Tunde Bello",
        department: "Finance",
        dueDate: "2026-08-20",
        priority: "Medium",
        relatedRequirement: "Financial Capacity",
        status: "Completed",
        createdAt: "2026-08-01",
        updatedAt: "2026-08-01",
      },
    ]),
    createAssessment("opp-cold-chain", [
      {
        id: "task-pencom",
        title: "Renew PENCOM certificate",
        description: "Upload the renewed certificate.",
        owner: "Amina Okonkwo",
        department: "Legal",
        dueDate: "2026-08-14",
        priority: "Critical",
        relatedRequirement: "Statutory Compliance",
        status: "Blocked",
        createdAt: "2026-08-01",
        updatedAt: "2026-08-01",
      },
    ]),
    createAssessment("opp-archived", [
      {
        id: "task-orphan",
        title: "Orphan task",
        description: "No opportunity record.",
        owner: "Chika Eze",
        department: "Operations",
        dueDate: "2026-08-12",
        priority: "Low",
        relatedRequirement: "Operations",
        status: "Not Started",
        createdAt: "2026-08-01",
        updatedAt: "2026-08-01",
      },
    ]),
  ],
  submissions: [],
}

describe("collectWorkspaceTasks", () => {
  it("flattens tasks from every loaded opportunity", () => {
    const tasks = collectWorkspaceTasks(workflowState, today)

    expect(tasks.map((task) => task.id).sort()).toEqual([
      "task-drainage",
      "task-pencom",
      "task-pricing",
    ])
    expect(tasks[0].opportunityHref).toMatch(/^\/opportunities\/opp-/)
  })

  it("marks incomplete tasks past their due date as overdue", () => {
    const tasks = collectWorkspaceTasks(workflowState, today)
    const byId = new Map(tasks.map((task) => [task.id, task]))

    expect(byId.get("task-drainage")?.isOverdue).toBe(true)
    expect(byId.get("task-pencom")?.isOverdue).toBe(true)
    expect(byId.get("task-pricing")?.isOverdue).toBe(false)
  })

  it("summarises total, completed, overdue and due-soon tasks", () => {
    const summary = getWorkspaceTaskSummary(
      collectWorkspaceTasks(workflowState, today),
      today
    )

    expect(summary).toEqual({
      total: 3,
      completed: 1,
      overdue: 2,
      dueSoon: 0,
    })
  })

  it("counts open tasks due in the next 7 days", () => {
    const tasks = collectWorkspaceTasks(workflowState, today).map((task) =>
      task.id === "task-pricing"
        ? { ...task, status: "In Progress" as const, dueDate: "2026-08-19" }
        : task
    )

    expect(getWorkspaceTaskSummary(tasks, today).dueSoon).toBe(1)
  })
})

describe("task filters and sorting", () => {
  const tasks = collectWorkspaceTasks(workflowState, today)

  it("filters by status, owner and overdue flag", () => {
    const defaults = getDefaultWorkspaceTaskFilters()

    expect(hasActiveWorkspaceTaskFilters(defaults)).toBe(false)
    expect(
      hasActiveWorkspaceTaskFilters({ ...defaults, overdueOnly: true })
    ).toBe(true)
    expect(filterWorkspaceTasks(tasks, defaults)).toHaveLength(3)
    expect(
      filterWorkspaceTasks(tasks, { ...defaults, status: "Blocked" })
    ).toHaveLength(1)
    expect(
      filterWorkspaceTasks(tasks, { ...defaults, owner: "Tunde Bello" })
    ).toHaveLength(1)
    expect(
      filterWorkspaceTasks(tasks, { ...defaults, overdueOnly: true })
    ).toHaveLength(2)
  })

  it("sorts by due date in both directions", () => {
    const ascending = sortWorkspaceTasksByDueDate(tasks, "asc")
    const descending = sortWorkspaceTasksByDueDate(tasks, "desc")

    expect(ascending.map((task) => task.dueDate)).toEqual([
      "2026-08-10",
      "2026-08-14",
      "2026-08-20",
    ])
    expect(descending.map((task) => task.dueDate)).toEqual([
      "2026-08-20",
      "2026-08-14",
      "2026-08-10",
    ])
  })

  it("describes the due date in plain words", () => {
    expect(getTaskDueHelper("2026-08-10", today)).toBe("Overdue by 5 days")
    expect(getTaskDueHelper("2026-08-15", today)).toBe("Due today")
    expect(getTaskDueHelper("2026-08-18", today)).toBe("Due in 3 days")
  })
})

describe("getTaskToggleUpdate", () => {
  it("marks a done task as not done and keeps every other field", () => {
    const task = collectWorkspaceTasks(workflowState, today).find(
      (item) => item.id === "task-pricing"
    )

    expect(task).toBeDefined()
    if (!task) {
      return
    }

    expect(getTaskToggleUpdate(task)).toMatchObject({
      id: "task-pricing",
      title: "Submit pricing workbook",
      owner: "Tunde Bello",
      status: "Not Started",
    })
  })

  it("marks an open task as completed", () => {
    const task = collectWorkspaceTasks(workflowState, today).find(
      (item) => item.id === "task-drainage"
    )

    expect(task).toBeDefined()
    if (!task) {
      return
    }

    expect(getTaskToggleUpdate(task).status).toBe("Completed")
  })
})
