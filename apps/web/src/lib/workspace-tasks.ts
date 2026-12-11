import type {
  BidTaskDepartment,
  BidTaskPriority,
  BidTaskStatus,
} from "@/lib/opportunity-options"
import type { OpportunityOwner } from "@/lib/mock-data"
import type { OpportunityAssessmentTaskUpdate } from "@/lib/data/domain"
import type { OpportunityWorkflowState } from "@/lib/data/repository"

/**
 * Pure task aggregation for the /tasks page.
 *
 * Tasks live inside each opportunity assessment record. This module flattens
 * them into one workspace list and provides filtering, sorting and the toggle
 * payload that goes back through the existing repository.
 */

export type WorkspaceTask = {
  id: string
  opportunityId: string
  opportunityTitle: string
  opportunityHref: string
  title: string
  description: string
  owner: OpportunityOwner
  department: BidTaskDepartment
  dueDate: string
  priority: BidTaskPriority
  relatedRequirement: string
  status: BidTaskStatus
  isOverdue: boolean
}

export type WorkspaceTaskFilters = {
  status: BidTaskStatus | "all"
  owner: OpportunityOwner | "all"
  overdueOnly: boolean
}

export type WorkspaceTaskSortDirection = "asc" | "desc"

export type WorkspaceTaskSummary = {
  total: number
  completed: number
  overdue: number
  dueSoon: number
}

const millisecondsPerDay = 24 * 60 * 60 * 1000

function parseDateValue(value: string) {
  return new Date(`${value}T00:00:00`)
}

function getStartOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function getDefaultWorkspaceTaskFilters(): WorkspaceTaskFilters {
  return {
    status: "all",
    owner: "all",
    overdueOnly: false,
  }
}

export function hasActiveWorkspaceTaskFilters(filters: WorkspaceTaskFilters) {
  return (
    filters.status !== "all" ||
    filters.owner !== "all" ||
    filters.overdueOnly
  )
}

export function getDaysUntilDue(dueDate: string, today: Date) {
  const due = parseDateValue(dueDate)

  if (Number.isNaN(due.getTime())) {
    return null
  }

  return Math.ceil(
    (due.getTime() - getStartOfDay(today).getTime()) / millisecondsPerDay
  )
}

export function isTaskOverdue(
  task: Pick<WorkspaceTask, "status" | "dueDate">,
  today = new Date()
) {
  if (task.status === "Completed") {
    return false
  }

  const due = parseDateValue(task.dueDate)

  if (Number.isNaN(due.getTime())) {
    return false
  }

  return due.getTime() < getStartOfDay(today).getTime()
}

export function getTaskDueHelper(dueDate: string, today = new Date()) {
  const daysUntilDue = getDaysUntilDue(dueDate, today)

  if (daysUntilDue === null) {
    return "No due date"
  }

  if (daysUntilDue < 0) {
    const days = Math.abs(daysUntilDue)

    return `Overdue by ${days} ${days === 1 ? "day" : "days"}`
  }

  if (daysUntilDue === 0) {
    return "Due today"
  }

  return `Due in ${daysUntilDue} ${daysUntilDue === 1 ? "day" : "days"}`
}

/**
 * Flatten every assessment task into one list. Tasks from archived
 * opportunities are skipped because the opportunity record is gone.
 */
export function collectWorkspaceTasks(
  state: OpportunityWorkflowState,
  today = new Date()
): WorkspaceTask[] {
  const opportunityById = new Map(
    state.opportunities.map((opportunity) => [opportunity.id, opportunity])
  )

  return state.assessments.flatMap((assessment) => {
    const opportunity = opportunityById.get(assessment.opportunityId)

    if (!opportunity) {
      return []
    }

    return assessment.tasks.map((task) => ({
      id: task.id,
      opportunityId: opportunity.id,
      opportunityTitle: opportunity.title,
      opportunityHref: `/opportunities/${opportunity.id}`,
      title: task.title,
      description: task.description,
      owner: task.owner,
      department: task.department,
      dueDate: task.dueDate,
      priority: task.priority,
      relatedRequirement: task.relatedRequirement,
      status: task.status,
      isOverdue: isTaskOverdue(task, today),
    }))
  })
}

export function filterWorkspaceTasks(
  tasks: readonly WorkspaceTask[],
  filters: WorkspaceTaskFilters
): WorkspaceTask[] {
  return tasks.filter((task) => {
    const matchesStatus =
      filters.status === "all" || task.status === filters.status
    const matchesOwner =
      filters.owner === "all" || task.owner === filters.owner
    const matchesOverdue = !filters.overdueOnly || task.isOverdue

    return matchesStatus && matchesOwner && matchesOverdue
  })
}

export function sortWorkspaceTasksByDueDate(
  tasks: readonly WorkspaceTask[],
  direction: WorkspaceTaskSortDirection = "asc"
): WorkspaceTask[] {
  return [...tasks].sort((first, second) => {
    const firstDue = parseDateValue(first.dueDate).getTime()
    const secondDue = parseDateValue(second.dueDate).getTime()
    const firstValue = Number.isNaN(firstDue)
      ? Number.POSITIVE_INFINITY
      : firstDue
    const secondValue = Number.isNaN(secondDue)
      ? Number.POSITIVE_INFINITY
      : secondDue
    const result = firstValue - secondValue

    if (result !== 0) {
      return direction === "asc" ? result : -result
    }

    return first.title.localeCompare(second.title)
  })
}

export function getWorkspaceTaskSummary(
  tasks: readonly WorkspaceTask[],
  today = new Date()
): WorkspaceTaskSummary {
  return tasks.reduce<WorkspaceTaskSummary>(
    (summary, task) => {
      summary.total += 1

      if (task.status === "Completed") {
        summary.completed += 1
      }

      if (task.isOverdue) {
        summary.overdue += 1
      }

      const daysUntilDue = getDaysUntilDue(task.dueDate, today)

      if (
        task.status !== "Completed" &&
        daysUntilDue !== null &&
        daysUntilDue >= 0 &&
        daysUntilDue <= 7
      ) {
        summary.dueSoon += 1
      }

      return summary
    },
    { total: 0, completed: 0, overdue: 0, dueSoon: 0 }
  )
}

/**
 * Build the full update payload for the existing repository. Marking a task
 * done keeps every other field, so the store only changes the status.
 */
export function getTaskToggleUpdate(
  task: WorkspaceTask
): OpportunityAssessmentTaskUpdate {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    owner: task.owner,
    department: task.department,
    dueDate: task.dueDate,
    priority: task.priority,
    relatedRequirement: task.relatedRequirement,
    status: task.status === "Completed" ? "Not Started" : "Completed",
  }
}
