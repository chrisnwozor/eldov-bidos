"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import {
  ArrowDownWideNarrowIcon,
  ArrowUpNarrowWideIcon,
  CheckCircle2Icon,
  CheckSquare2Icon,
  ClipboardListIcon,
  CircleIcon,
  SearchXIcon,
  XIcon,
} from "lucide-react"

import {
  bidTaskStatuses,
  opportunityOwners,
  useOpportunities,
  type BidTaskPriority,
  type BidTaskStatus,
  type OpportunityOwner,
} from "@/lib/data"
import {
  collectWorkspaceTasks,
  filterWorkspaceTasks,
  getDefaultWorkspaceTaskFilters,
  getTaskDueHelper,
  getTaskToggleUpdate,
  getWorkspaceTaskSummary,
  hasActiveWorkspaceTaskFilters,
  sortWorkspaceTasksByDueDate,
  type WorkspaceTask,
  type WorkspaceTaskFilters,
  type WorkspaceTaskSortDirection,
} from "@/lib/workspace-tasks"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  dateFormatter,
  getToday,
} from "@/components/opportunities/opportunity-utils"

const taskStatusStyles: Record<BidTaskStatus, string> = {
  "Not Started": "border-zinc-200 bg-zinc-50 text-zinc-700",
  "In Progress": "border-blue-200 bg-blue-50 text-blue-700",
  Blocked: "border-red-200 bg-red-50 text-red-700",
  Completed: "border-emerald-200 bg-emerald-50 text-emerald-700",
}

const priorityStyles: Record<BidTaskPriority, string> = {
  Low: "border-zinc-200 bg-zinc-50 text-zinc-600",
  Medium: "border-blue-200 bg-blue-50 text-blue-700",
  High: "border-amber-200 bg-amber-50 text-amber-800",
  Critical: "border-red-200 bg-red-50 text-red-700",
}

function formatDueDate(dueDate: string) {
  const date = new Date(`${dueDate}T00:00:00`)

  if (Number.isNaN(date.getTime())) {
    return "No due date"
  }

  return dateFormatter.format(date)
}

export function TasksClient() {
  const today = useMemo(() => getToday(), [])
  const { state, isHydrated, upsertAssessmentTask } = useOpportunities()
  const [filters, setFilters] = useState<WorkspaceTaskFilters>(() =>
    getDefaultWorkspaceTaskFilters()
  )
  const [sortDirection, setSortDirection] =
    useState<WorkspaceTaskSortDirection>("asc")
  const [pendingTaskId, setPendingTaskId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const tasks = useMemo(
    () => collectWorkspaceTasks(state, today),
    [state, today]
  )
  const filteredTasks = useMemo(
    () =>
      sortWorkspaceTasksByDueDate(
        filterWorkspaceTasks(tasks, filters),
        sortDirection
      ),
    [filters, sortDirection, tasks]
  )
  const summary = useMemo(
    () => getWorkspaceTaskSummary(tasks, today),
    [tasks, today]
  )
  const filtersActive = hasActiveWorkspaceTaskFilters(filters)

  async function handleToggleTask(task: WorkspaceTask) {
    const wasCompleted = task.status === "Completed"

    setPendingTaskId(task.id)

    try {
      await upsertAssessmentTask(task.opportunityId, getTaskToggleUpdate(task))
      setMessage(
        wasCompleted
          ? `“${task.title}” marked not done.`
          : `“${task.title}” marked done.`
      )
    } catch {
      setMessage(`Could not save “${task.title}”. Try again.`)
    } finally {
      setPendingTaskId(null)
    }
  }

  if (!isHydrated) {
    return <TasksSkeleton />
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-col gap-3 border-b border-zinc-200 pb-4">
        <p className="text-xs font-semibold uppercase tracking-normal text-amber-700">
          Execution
        </p>
        <h1 className="text-2xl font-semibold tracking-normal text-zinc-950 sm:text-[1.9rem]">
          Tasks
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-zinc-600">
          Every bid preparation task from the opportunity assessments. Mark a
          task done and the change saves through the active data source.
        </p>
      </section>

      <section
        aria-label="Task summary"
        className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <TaskSummaryCard
          label="Total tasks"
          value={summary.total}
          helper="Across all opportunities"
          icon={ClipboardListIcon}
          tone="neutral"
        />
        <TaskSummaryCard
          label="Completed"
          value={summary.completed}
          helper="Marked done"
          icon={CheckCircle2Icon}
          tone="success"
        />
        <TaskSummaryCard
          label="Overdue"
          value={summary.overdue}
          helper="Open tasks past the due date"
          icon={SearchXIcon}
          tone={summary.overdue > 0 ? "danger" : "neutral"}
        />
        <TaskSummaryCard
          label="Due in 7 days"
          value={summary.dueSoon}
          helper="Open tasks with a near due date"
          icon={CheckSquare2Icon}
          tone={summary.dueSoon > 0 ? "warning" : "neutral"}
        />
      </section>

      <section
        aria-label="Task filters"
        className="min-w-0 rounded-lg border border-zinc-200 bg-white p-3 shadow-xs"
      >
        <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(10rem,1fr))_auto_auto] lg:items-end">
          <div className="min-w-0">
            <Label
              htmlFor="task-status-filter"
              className="mb-1.5 text-xs font-medium text-zinc-600"
            >
              Status
            </Label>
            <Select
              id="task-status-filter"
              value={filters.status}
              className="h-9"
              onChange={(event) =>
                setFilters({
                  ...filters,
                  status: event.target.value as BidTaskStatus | "all",
                })
              }
            >
              <option value="all">All statuses</option>
              {bidTaskStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          </div>

          <div className="min-w-0">
            <Label
              htmlFor="task-owner-filter"
              className="mb-1.5 text-xs font-medium text-zinc-600"
            >
              Owner
            </Label>
            <Select
              id="task-owner-filter"
              value={filters.owner}
              className="h-9"
              onChange={(event) =>
                setFilters({
                  ...filters,
                  owner: event.target.value as OpportunityOwner | "all",
                })
              }
            >
              <option value="all">All owners</option>
              {opportunityOwners.map((owner) => (
                <option key={owner} value={owner}>
                  {owner}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex min-w-0 items-end">
            <label
              htmlFor="task-overdue-filter"
              className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-700"
            >
              <input
                id="task-overdue-filter"
                type="checkbox"
                checked={filters.overdueOnly}
                onChange={(event) =>
                  setFilters({ ...filters, overdueOnly: event.target.checked })
                }
                className="size-4 rounded border-zinc-300 accent-slate-950"
              />
              Overdue only
            </label>
          </div>

          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-lg bg-white"
            onClick={() =>
              setSortDirection((direction) =>
                direction === "asc" ? "desc" : "asc"
              )
            }
            aria-label={`Sort by due date ${
              sortDirection === "asc" ? "descending" : "ascending"
            }`}
          >
            {sortDirection === "asc" ? (
              <ArrowUpNarrowWideIcon aria-hidden="true" />
            ) : (
              <ArrowDownWideNarrowIcon aria-hidden="true" />
            )}
            Due date
          </Button>

          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-lg bg-white"
            disabled={!filtersActive}
            onClick={() => setFilters(getDefaultWorkspaceTaskFilters())}
          >
            <XIcon aria-hidden="true" />
            Clear filters
          </Button>
        </div>
      </section>

      {message ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm leading-6 text-emerald-900"
        >
          {message}
        </div>
      ) : null}

      {tasks.length === 0 ? (
        <TaskEmptyState
          title="No bid tasks yet"
          description="Tasks come from an opportunity assessment. Open an opportunity, then add tasks in the Assessment step."
          showClearFilters={false}
        />
      ) : filteredTasks.length === 0 ? (
        <TaskEmptyState
          title="No tasks match these filters"
          description="Change the status or owner filter, or turn off the overdue filter."
          showClearFilters
          onClearFilters={() => setFilters(getDefaultWorkspaceTaskFilters())}
        />
      ) : (
        <>
          <Card className="hidden min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0 md:block">
            <CardHeader className="border-b border-zinc-200 px-4 py-4">
              <CardTitle className="text-base font-semibold tracking-normal text-zinc-950">
                Task board
              </CardTitle>
              <CardDescription className="mt-1 text-sm text-zinc-500">
                Showing {filteredTasks.length} of {tasks.length} tasks, sorted by
                due date.
              </CardDescription>
            </CardHeader>
            <CardContent className="min-w-0 p-0">
              <Table className="min-w-[880px]">
                <TableCaption className="sr-only">
                  Bid preparation tasks with opportunity, owner, due date,
                  status and a done toggle.
                </TableCaption>
                <TableHeader>
                  <TableRow className="border-zinc-200 bg-zinc-50 hover:bg-zinc-50">
                    <TableHead className="w-[34%] px-4 text-xs font-semibold uppercase text-zinc-500">
                      Task
                    </TableHead>
                    <TableHead className="w-[26%] text-xs font-semibold uppercase text-zinc-500">
                      Opportunity
                    </TableHead>
                    <TableHead className="w-[15%] text-xs font-semibold uppercase text-zinc-500">
                      Owner
                    </TableHead>
                    <TableHead className="w-[15%] text-xs font-semibold uppercase text-zinc-500">
                      Due date
                    </TableHead>
                    <TableHead className="w-[12%] text-xs font-semibold uppercase text-zinc-500">
                      Status
                    </TableHead>
                    <TableHead className="w-12 px-4 text-right text-xs font-semibold uppercase text-zinc-500">
                      <span className="sr-only">Done</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTasks.map((task) => (
                    <TableRow
                      key={task.id}
                      className={cn(
                        "border-zinc-200 hover:bg-zinc-50/80",
                        task.isOverdue && "bg-red-50/50 hover:bg-red-50"
                      )}
                    >
                      <TableCell className="whitespace-normal px-4 py-3">
                        <div className="min-w-0">
                          <p className="font-medium leading-5 text-zinc-950">
                            {task.title}
                          </p>
                          <div className="mt-1 flex min-w-0 flex-wrap items-center gap-2 text-xs text-zinc-500">
                            <span>{task.department}</span>
                            <Badge
                              variant="outline"
                              className={cn(
                                "h-5 rounded-md px-1.5 text-[11px] font-medium",
                                priorityStyles[task.priority]
                              )}
                            >
                              {task.priority}
                            </Badge>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-normal py-3">
                        <Link
                          href={task.opportunityHref}
                          className="block min-w-0 truncate text-sm font-medium text-amber-700 underline-offset-2 hover:underline"
                        >
                          {task.opportunityTitle}
                        </Link>
                      </TableCell>
                      <TableCell className="whitespace-normal py-3 text-sm text-zinc-700">
                        {task.owner}
                      </TableCell>
                      <TableCell className="whitespace-normal py-3">
                        <span
                          className={cn(
                            "block text-sm tabular-nums text-zinc-700",
                            task.isOverdue && "font-medium text-red-700"
                          )}
                        >
                          {formatDueDate(task.dueDate)}
                        </span>
                        <span
                          className={cn(
                            "mt-0.5 block text-xs text-zinc-500",
                            task.isOverdue && "font-medium text-red-600"
                          )}
                        >
                          {getTaskDueHelper(task.dueDate, today)}
                        </span>
                      </TableCell>
                      <TableCell className="py-3">
                        <Badge
                          variant="outline"
                          className={cn(
                            "rounded-md font-medium",
                            taskStatusStyles[task.status]
                          )}
                        >
                          {task.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-right">
                        <TaskDoneCheckbox
                          task={task}
                          isPending={pendingTaskId === task.id}
                          onToggle={handleToggleTask}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <ul className="grid min-w-0 gap-3 md:hidden" aria-label="Task board">
            {filteredTasks.map((task) => (
              <li key={task.id}>
                <article
                  className={cn(
                    "rounded-lg border bg-white p-4 shadow-xs",
                    task.isOverdue ? "border-red-200" : "border-zinc-200"
                  )}
                >
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold leading-5 text-zinc-950">
                        {task.title}
                      </p>
                      <Link
                        href={task.opportunityHref}
                        className="mt-1 block truncate text-xs font-medium text-amber-700 underline-offset-2 hover:underline"
                      >
                        {task.opportunityTitle}
                      </Link>
                    </div>
                    <Badge
                      variant="outline"
                      className={cn(
                        "shrink-0 rounded-md font-medium",
                        taskStatusStyles[task.status]
                      )}
                    >
                      {task.status}
                    </Badge>
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-zinc-100 pt-3 text-xs">
                    <div className="min-w-0">
                      <dt className="font-medium uppercase text-zinc-500">
                        Owner
                      </dt>
                      <dd className="mt-0.5 truncate text-zinc-700">
                        {task.owner}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="font-medium uppercase text-zinc-500">
                        Due date
                      </dt>
                      <dd
                        className={cn(
                          "mt-0.5 tabular-nums text-zinc-700",
                          task.isOverdue && "font-medium text-red-700"
                        )}
                      >
                        {formatDueDate(task.dueDate)}
                        <span className="block text-[11px]">
                          {getTaskDueHelper(task.dueDate, today)}
                        </span>
                      </dd>
                    </div>
                  </dl>

                  <Button
                    type="button"
                    variant="outline"
                    className="mt-3 w-full rounded-lg bg-white"
                    disabled={pendingTaskId === task.id}
                    onClick={() => {
                      void handleToggleTask(task)
                    }}
                  >
                    {task.status === "Completed" ? (
                      <CircleIcon aria-hidden="true" />
                    ) : (
                      <CheckCircle2Icon aria-hidden="true" />
                    )}
                    {task.status === "Completed" ? "Mark not done" : "Mark done"}
                  </Button>
                </article>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

function TaskDoneCheckbox({
  task,
  isPending,
  onToggle,
}: {
  task: WorkspaceTask
  isPending: boolean
  onToggle: (task: WorkspaceTask) => Promise<void>
}) {
  const isCompleted = task.status === "Completed"

  return (
    <label
      className="inline-flex cursor-pointer items-center justify-center rounded-md p-1.5 hover:bg-zinc-100"
      title={isCompleted ? "Mark not done" : "Mark done"}
    >
      <input
        type="checkbox"
        checked={isCompleted}
        disabled={isPending}
        aria-label={`Mark ${task.title} as ${
          isCompleted ? "not done" : "done"
        }`}
        onChange={() => {
          void onToggle(task)
        }}
        className="size-4 rounded border-zinc-300 accent-slate-950"
      />
    </label>
  )
}

function TaskSummaryCard({
  label,
  value,
  helper,
  icon: Icon,
  tone,
}: {
  label: string
  value: number
  helper: string
  icon: typeof ClipboardListIcon
  tone: "neutral" | "success" | "warning" | "danger"
}) {
  return (
    <Card className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0 p-4">
        <div className="min-w-0">
          <CardDescription className="text-xs font-semibold uppercase text-zinc-500">
            {label}
          </CardDescription>
          <CardTitle
            className={cn(
              "mt-2 text-2xl font-semibold tabular-nums tracking-normal",
              tone === "success" && "text-emerald-700",
              tone === "warning" && "text-amber-700",
              tone === "danger" && "text-red-700",
              tone === "neutral" && "text-zinc-950"
            )}
          >
            {value}
          </CardTitle>
          <p className="mt-1 line-clamp-2 text-xs leading-5 text-zinc-500">
            {helper}
          </p>
        </div>
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
        >
          <Icon className="size-4" />
        </span>
      </CardHeader>
    </Card>
  )
}

function TaskEmptyState({
  title,
  description,
  showClearFilters,
  onClearFilters,
}: {
  title: string
  description: string
  showClearFilters: boolean
  onClearFilters?: () => void
}) {
  return (
    <section className="rounded-lg border border-zinc-200 bg-white px-4 py-12 shadow-xs">
      <div className="mx-auto flex max-w-md flex-col items-center text-center">
        <span
          aria-hidden="true"
          className="flex size-10 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500"
        >
          <ClipboardListIcon className="size-5" />
        </span>
        <h2 className="mt-3 text-sm font-semibold text-zinc-950">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-zinc-500">{description}</p>
        <div className="mt-4 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Button
            variant="outline"
            nativeButton={false}
            className="rounded-lg bg-white"
            render={<Link href="/opportunities" />}
          >
            Open opportunities
          </Button>
          {showClearFilters && onClearFilters ? (
            <Button
              type="button"
              className="rounded-lg bg-slate-950 hover:bg-slate-800"
              onClick={onClearFilters}
            >
              Clear filters
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  )
}

function TasksSkeleton() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Skeleton className="h-24 w-full rounded-lg" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {["one", "two", "three", "four"].map((key) => (
          <Skeleton key={key} className="h-28 rounded-lg" />
        ))}
      </div>
      <Skeleton className="h-16 w-full rounded-lg" />
      <Skeleton className="h-72 w-full rounded-lg" />
    </div>
  )
}
