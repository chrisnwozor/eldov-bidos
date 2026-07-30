"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { useEffect, useMemo, useRef, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  ArrowLeftIcon,
  CheckCircle2Icon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  FileSearchIcon,
  GaugeIcon,
  PencilIcon,
  PlusIcon,
  SaveIcon,
  Trash2Icon,
} from "lucide-react"
import {
  useForm,
  useWatch,
  type UseFormRegisterReturn,
  type UseFormReturn,
} from "react-hook-form"
import { z } from "zod"

import type { OpportunityOwner } from "@/lib/mock-data"
import { opportunityOwners } from "@/lib/mock-data"
import {
  assessmentCategories,
  assessmentCategoryIds,
  assessmentItemStatuses,
  assessmentRiskLevels,
  bidTaskDepartments,
  bidTaskPriorities,
  bidTaskStatuses,
  managementDecisionOutcomes,
  useDemoOpportunityStore,
  type AssessmentItemStatus,
  type AssessmentRiskLevel,
  type BidTaskDepartment,
  type BidTaskPriority,
  type BidTaskStatus,
  type ManagementDecisionOutcome,
  type OpportunityAssessmentItem,
  type OpportunityAssessmentRecord,
  type OpportunityAssessmentTask,
} from "@/lib/demo-opportunity-store"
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
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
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
import { Textarea } from "@/components/ui/textarea"
import {
  dateFormatter,
  getToday,
  stageStyles,
} from "@/components/opportunities/opportunity-utils"

type ToastState = {
  tone: "success" | "error"
  message: string
}

type TaskFilters = {
  owner: OpportunityOwner | "all"
  priority: BidTaskPriority | "all"
  status: BidTaskStatus | "all"
}

type Recommendation = {
  label: "Recommended to Bid" | "Management Review Required" | "Not Recommended"
  tone: "success" | "warning" | "danger"
  helper: string
}

const dateInputPattern = /^\d{4}-\d{2}-\d{2}$/

const activeOpportunityOwners = opportunityOwners.filter(
  (owner): owner is Exclude<OpportunityOwner, "Unassigned"> =>
    owner !== "Unassigned"
)

const assessmentItemSchema = z.object({
  categoryId: z.enum(assessmentCategoryIds),
  score: z
    .number()
    .int("Use a whole number from 0 to 5.")
    .min(0, "Score cannot be below 0.")
    .max(5, "Score cannot exceed 5."),
  notes: z.string(),
  riskLevel: z.enum(assessmentRiskLevels),
  reviewer: z.enum(opportunityOwners),
  status: z.enum(assessmentItemStatuses),
  updatedAt: z.string(),
})

const assessmentFormSchema = z.object({
  items: z
    .array(assessmentItemSchema)
    .length(assessmentCategories.length, "Review every assessment category."),
})

type AssessmentFormValues = z.infer<typeof assessmentFormSchema>

const decisionFormSchema = z.object({
  status: z
    .union([z.literal(""), z.enum(managementDecisionOutcomes)])
    .refine((value) => value !== "", "Select a management decision."),
  reason: z.string().trim().min(1, "Enter the decision reason."),
  decisionMaker: z
    .enum(opportunityOwners)
    .refine((value) => value !== "Unassigned", "Select a decision maker."),
  decisionDate: z
    .string()
    .regex(dateInputPattern, "Enter a valid decision date."),
})

type DecisionFormValues = {
  status: ManagementDecisionOutcome | ""
  reason: string
  decisionMaker: OpportunityOwner
  decisionDate: string
}

const taskFormSchema = z.object({
  title: z.string().trim().min(3, "Enter a task title."),
  description: z.string().trim().min(8, "Enter a useful task description."),
  owner: z
    .enum(opportunityOwners)
    .refine((value) => value !== "Unassigned", "Select a task owner."),
  department: z.enum(bidTaskDepartments),
  dueDate: z.string().regex(dateInputPattern, "Enter a valid due date."),
  priority: z.enum(bidTaskPriorities),
  relatedRequirement: z
    .string()
    .trim()
    .min(1, "Select the related requirement."),
  status: z.enum(bidTaskStatuses),
})

type TaskFormValues = {
  title: string
  description: string
  owner: OpportunityOwner
  department: BidTaskDepartment
  dueDate: string
  priority: BidTaskPriority
  relatedRequirement: string
  status: BidTaskStatus
}

const riskStyles: Record<AssessmentRiskLevel, string> = {
  Low: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Medium: "border-amber-200 bg-amber-50 text-amber-800",
  High: "border-red-200 bg-red-50 text-red-700",
  Critical: "border-red-300 bg-red-100 text-red-800",
}

const itemStatusStyles: Record<AssessmentItemStatus, string> = {
  "Not Started": "border-zinc-200 bg-zinc-50 text-zinc-700",
  "In Progress": "border-blue-200 bg-blue-50 text-blue-700",
  Completed: "border-emerald-200 bg-emerald-50 text-emerald-700",
}

const taskStatusStyles: Record<BidTaskStatus, string> = {
  "Not Started": "border-zinc-200 bg-zinc-50 text-zinc-700",
  "In Progress": "border-blue-200 bg-blue-50 text-blue-700",
  Blocked: "border-red-200 bg-red-50 text-red-700",
  Completed: "border-emerald-200 bg-emerald-50 text-emerald-700",
}

const priorityStyles: Record<BidTaskPriority, string> = {
  Low: "border-zinc-200 bg-zinc-50 text-zinc-700",
  Medium: "border-blue-200 bg-blue-50 text-blue-700",
  High: "border-amber-200 bg-amber-50 text-amber-800",
  Critical: "border-red-200 bg-red-50 text-red-700",
}

const decisionStyles: Record<
  OpportunityAssessmentRecord["decision"]["status"],
  string
> = {
  Undecided: "border-zinc-200 bg-zinc-50 text-zinc-700",
  Pursue: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Hold: "border-amber-200 bg-amber-50 text-amber-800",
  Decline: "border-red-200 bg-red-50 text-red-700",
}

function getDateInputValue(date: Date) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, "0")
  const day = `${date.getDate()}`.padStart(2, "0")

  return `${year}-${month}-${day}`
}

function formatDate(value: string | null | undefined) {
  if (!value) {
    return "Pending"
  }

  return dateFormatter.format(new Date(`${value.split("T")[0]}T00:00:00`))
}

function formatSubmissionDeadline(value: string | null | undefined) {
  if (!value) {
    return "Pending"
  }

  if (value.includes("T")) {
    return new Intl.DateTimeFormat("en-NG", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value))
  }

  return formatDate(value)
}

function createEmptyAssessment(opportunityId: string): OpportunityAssessmentRecord {
  const today = getDateInputValue(new Date())

  return {
    opportunityId,
    lastUpdated: today,
    items: assessmentCategories.map((category) => ({
      categoryId: category.id,
      score: 0,
      notes: "",
      riskLevel: "Medium",
      reviewer: "Unassigned",
      status: "Not Started",
      updatedAt: today,
    })),
    decision: {
      status: "Undecided",
      reason: "",
      decisionMaker: "",
      decisionDate: "",
    },
    tasks: [],
  }
}

function normalizeAssessmentItems(
  items: readonly OpportunityAssessmentItem[]
): OpportunityAssessmentItem[] {
  const itemByCategoryId = new Map(
    items.map((item) => [item.categoryId, item])
  )
  const today = getDateInputValue(new Date())

  return assessmentCategories.map((category) => {
    const item = itemByCategoryId.get(category.id)

    return (
      item ?? {
        categoryId: category.id,
        score: 0,
        notes: "",
        riskLevel: "Medium",
        reviewer: "Unassigned",
        status: "Not Started",
        updatedAt: today,
      }
    )
  })
}

function getAssessmentFormValues(
  assessment: OpportunityAssessmentRecord
): AssessmentFormValues {
  return {
    items: normalizeAssessmentItems(assessment.items),
  }
}

function getDecisionFormValues(
  assessment: OpportunityAssessmentRecord,
  fallbackDecisionMaker: OpportunityOwner
): DecisionFormValues {
  return {
    status:
      assessment.decision.status === "Undecided"
        ? ""
        : assessment.decision.status,
    reason: assessment.decision.reason,
    decisionMaker: assessment.decision.decisionMaker || fallbackDecisionMaker,
    decisionDate:
      assessment.decision.decisionDate || getDateInputValue(new Date()),
  }
}

function getDefaultTaskValues(): TaskFormValues {
  return {
    title: "",
    description: "",
    owner: "Amina Okonkwo",
    department: "Procurement",
    dueDate: getDateInputValue(new Date()),
    priority: "Medium",
    relatedRequirement: assessmentCategories[0].label,
    status: "Not Started",
  }
}

function getTaskFormValues(task: OpportunityAssessmentTask | null): TaskFormValues {
  if (!task) {
    return getDefaultTaskValues()
  }

  return {
    title: task.title,
    description: task.description,
    owner: task.owner,
    department: task.department,
    dueDate: task.dueDate,
    priority: task.priority,
    relatedRequirement: task.relatedRequirement,
    status: task.status,
  }
}

function calculateCategoryScore(score: number) {
  return Math.round((Math.min(5, Math.max(0, score)) / 5) * 100)
}

function calculateAssessmentScore(items: readonly OpportunityAssessmentItem[]) {
  const totalWeight = assessmentCategories.reduce(
    (total, category) => total + category.weight,
    0
  )
  const scoreByCategoryId = new Map(
    items.map((item) => [item.categoryId, Number(item.score) || 0])
  )
  const weightedScore = assessmentCategories.reduce((total, category) => {
    const score = scoreByCategoryId.get(category.id) ?? 0

    return total + (Math.min(5, Math.max(0, score)) / 5) * category.weight
  }, 0)

  return Math.round((weightedScore / totalWeight) * 100)
}

function getRecommendation(score: number): Recommendation {
  if (score >= 75) {
    return {
      label: "Recommended to Bid",
      tone: "success",
      helper: "Assessment indicates the opportunity is commercially and operationally viable.",
    }
  }

  if (score >= 50) {
    return {
      label: "Management Review Required",
      tone: "warning",
      helper: "Management should review blockers, risk appetite and resource trade-offs.",
    }
  }

  return {
    label: "Not Recommended",
    tone: "danger",
    helper: "Current evidence suggests the opportunity should not proceed without material changes.",
  }
}

function getRecommendationStyles(tone: Recommendation["tone"]) {
  if (tone === "success") {
    return "border-emerald-200 bg-emerald-50 text-emerald-800"
  }

  if (tone === "warning") {
    return "border-amber-200 bg-amber-50 text-amber-900"
  }

  return "border-red-200 bg-red-50 text-red-800"
}

function getTaskCompletionPercentage(tasks: readonly OpportunityAssessmentTask[]) {
  if (tasks.length === 0) {
    return 0
  }

  const completed = tasks.filter((task) => task.status === "Completed").length

  return Math.round((completed / tasks.length) * 100)
}

function isTaskOverdue(task: OpportunityAssessmentTask, today: Date) {
  return (
    task.status !== "Completed" &&
    new Date(`${task.dueDate}T00:00:00`).getTime() < today.getTime()
  )
}

function getAssessmentItemsSignature(items: readonly OpportunityAssessmentItem[]) {
  return items
    .map(
      (item) =>
        `${item.categoryId}:${item.score}:${item.riskLevel}:${item.reviewer}:${item.status}:${item.notes}`
    )
    .join("|")
}

function getDecisionSignature(assessment: OpportunityAssessmentRecord) {
  const decision = assessment.decision

  return `${decision.status}:${decision.reason}:${decision.decisionMaker}:${decision.decisionDate}`
}

export function AssessmentClient({ opportunityId }: { opportunityId: string }) {
  const today = useMemo(() => getToday(), [])
  const toastTimeoutRef = useRef<number | null>(null)
  const appliedItemsSignatureRef = useRef<string | null>(null)
  const appliedDecisionSignatureRef = useRef<string | null>(null)
  const {
    state,
    isHydrated,
    saveAssessmentItems,
    saveAssessmentDecision,
    upsertAssessmentTask,
    deleteAssessmentTask,
  } = useDemoOpportunityStore()
  const [taskFilters, setTaskFilters] = useState<TaskFilters>({
    owner: "all",
    priority: "all",
    status: "all",
  })
  const [taskDialogOpen, setTaskDialogOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<OpportunityAssessmentTask | null>(
    null
  )
  const [toast, setToast] = useState<ToastState | null>(null)

  const opportunity =
    state.opportunities.find((item) => item.id === opportunityId) ?? null
  const intakeReview =
    state.intakeReviews.find((review) => review.opportunityId === opportunityId) ??
    null
  const assessment = useMemo(
    () =>
      state.assessments.find((item) => item.opportunityId === opportunityId) ??
      createEmptyAssessment(opportunityId),
    [opportunityId, state.assessments]
  )
  const assessmentDefaults = useMemo(
    () => getAssessmentFormValues(assessment),
    [assessment]
  )
  const decisionDefaults = useMemo(
    () =>
      getDecisionFormValues(
        assessment,
        opportunity?.owner ?? "Unassigned"
      ),
    [assessment, opportunity?.owner]
  )

  const assessmentForm = useForm<AssessmentFormValues>({
    resolver: zodResolver(assessmentFormSchema),
    defaultValues: assessmentDefaults,
    mode: "onSubmit",
  })
  const decisionForm = useForm<DecisionFormValues>({
    resolver: zodResolver(decisionFormSchema),
    defaultValues: decisionDefaults,
    mode: "onSubmit",
  })
  const watchedItems =
    useWatch({ control: assessmentForm.control, name: "items" }) ??
    assessmentDefaults.items
  const overallScore = useMemo(
    () => calculateAssessmentScore(watchedItems),
    [watchedItems]
  )
  const recommendation = getRecommendation(overallScore)
  const taskCompletionPercentage = getTaskCompletionPercentage(assessment.tasks)
  const overdueTaskCount = assessment.tasks.filter((task) =>
    isTaskOverdue(task, today)
  ).length
  const filteredTasks = useMemo(
    () =>
      assessment.tasks.filter((task) => {
        const matchesOwner =
          taskFilters.owner === "all" || task.owner === taskFilters.owner
        const matchesPriority =
          taskFilters.priority === "all" ||
          task.priority === taskFilters.priority
        const matchesStatus =
          taskFilters.status === "all" || task.status === taskFilters.status

        return matchesOwner && matchesPriority && matchesStatus
      }),
    [assessment.tasks, taskFilters]
  )
  const title =
    intakeReview?.tenderIdentity.tenderTitle ??
    opportunity?.title ??
    "Opportunity not found"
  const agency =
    intakeReview?.tenderIdentity.procuringAgency ??
    opportunity?.agency ??
    "No procuring agency available"
  const submissionDeadline =
    intakeReview?.importantDates.submissionDeadline ?? opportunity?.deadline
  const currentStage = opportunity?.stage ?? "Assessment"
  const decisionStatus = assessment.decision.status

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        window.clearTimeout(toastTimeoutRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!isHydrated) {
      return
    }

    const signature = getAssessmentItemsSignature(assessment.items)

    if (appliedItemsSignatureRef.current === signature) {
      return
    }

    assessmentForm.reset(getAssessmentFormValues(assessment))
    appliedItemsSignatureRef.current = signature
  }, [assessment, assessmentForm, isHydrated])

  useEffect(() => {
    if (!isHydrated) {
      return
    }

    const signature = getDecisionSignature(assessment)

    if (appliedDecisionSignatureRef.current === signature) {
      return
    }

    decisionForm.reset(
      getDecisionFormValues(assessment, opportunity?.owner ?? "Unassigned")
    )
    appliedDecisionSignatureRef.current = signature
  }, [assessment, decisionForm, isHydrated, opportunity?.owner])

  function showToast(nextToast: ToastState) {
    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current)
    }

    setToast(nextToast)
    toastTimeoutRef.current = window.setTimeout(() => {
      setToast(null)
      toastTimeoutRef.current = null
    }, 4000)
  }

  function handleSaveAssessment(values: AssessmentFormValues) {
    saveAssessmentItems(opportunityId, values.items)
    appliedItemsSignatureRef.current = getAssessmentItemsSignature(values.items)
    showToast({
      tone: "success",
      message: "Assessment scoring saved locally.",
    })
  }

  function handleSaveDecision(values: DecisionFormValues) {
    if (values.status === "") {
      return
    }

    saveAssessmentDecision(opportunityId, {
      status: values.status,
      reason: values.reason,
      decisionMaker: values.decisionMaker,
      decisionDate: values.decisionDate,
    })
    showToast({
      tone: "success",
      message:
        values.status === "Pursue"
          ? "Decision saved. Opportunity moved to Preparation at 50% readiness."
          : `Decision saved. Opportunity moved to ${values.status}.`,
    })
  }

  function openNewTaskDialog() {
    setEditingTask(null)
    setTaskDialogOpen(true)
  }

  function openEditTaskDialog(task: OpportunityAssessmentTask) {
    setEditingTask(task)
    setTaskDialogOpen(true)
  }

  function handleSaveTask(values: TaskFormValues) {
    upsertAssessmentTask(opportunityId, {
      id: editingTask?.id,
      ...values,
    })
    showToast({
      tone: "success",
      message: editingTask ? "Task updated locally." : "Task added locally.",
    })
  }

  function updateTask(
    task: OpportunityAssessmentTask,
    update: Partial<Pick<OpportunityAssessmentTask, "owner" | "status">>
  ) {
    upsertAssessmentTask(opportunityId, {
      id: task.id,
      title: task.title,
      description: task.description,
      owner: update.owner ?? task.owner,
      department: task.department,
      dueDate: task.dueDate,
      priority: task.priority,
      relatedRequirement: task.relatedRequirement,
      status: update.status ?? task.status,
    })
  }

  function handleDeleteTask(taskId: string) {
    deleteAssessmentTask(opportunityId, taskId)
    showToast({ tone: "success", message: "Task deleted locally." })
  }

  if (!isHydrated) {
    return <AssessmentSkeleton />
  }

  if (!opportunity) {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <Button
          variant="ghost"
          nativeButton={false}
          className="-ml-2 w-fit rounded-lg text-zinc-600"
          render={<Link href="/opportunities" />}
        >
          <ArrowLeftIcon aria-hidden="true" />
          Back to Opportunities
        </Button>
        <Card className="rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
          <CardContent className="flex min-h-64 flex-col items-center justify-center px-4 py-12 text-center">
            <span
              aria-hidden="true"
              className="flex size-10 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500"
            >
              <FileSearchIcon className="size-5" />
            </span>
            <h1 className="mt-3 text-base font-semibold text-zinc-950">
              Opportunity not found
            </h1>
            <p className="mt-1 max-w-md text-sm leading-6 text-zinc-500">
              This local demo store does not contain an opportunity with this
              identifier.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-col gap-4 border-b border-zinc-200 pb-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0 max-w-4xl">
          <Button
            variant="ghost"
            nativeButton={false}
            className="mb-2 -ml-2 rounded-lg text-zinc-600"
            render={<Link href="/opportunities" />}
          >
            <ArrowLeftIcon aria-hidden="true" />
            Back to Opportunities
          </Button>
          <p className="text-xs font-semibold uppercase tracking-normal text-amber-700">
            Bid assessment
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-normal text-zinc-950 sm:text-[1.9rem]">
            {title}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-600">
            {agency}
          </p>
          <WorkflowNav opportunityId={opportunityId} active="assessment" />
        </div>
        <div className="grid min-w-0 gap-2 sm:grid-cols-2 xl:min-w-[39rem] xl:grid-cols-4">
          <HeaderMetric label="Submission deadline">
            {formatSubmissionDeadline(submissionDeadline)}
          </HeaderMetric>
          <HeaderMetric label="Current stage">
            <Badge
              variant="outline"
              className={cn("rounded-md font-medium", stageStyles[currentStage])}
            >
              {currentStage}
            </Badge>
          </HeaderMetric>
          <HeaderMetric label="Overall score">
            <span className="tabular-nums">{overallScore}%</span>
          </HeaderMetric>
          <HeaderMetric label="Decision status">
            <Badge
              variant="outline"
              className={cn("rounded-md font-medium", decisionStyles[decisionStatus])}
            >
              {decisionStatus}
            </Badge>
          </HeaderMetric>
        </div>
      </section>

      <section
        aria-label="Assessment summary"
        className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-4"
      >
        <SummaryTile
          label="Weighted score"
          value={`${overallScore}%`}
          helper="Calculated from 11 weighted categories"
          tone={recommendation.tone}
          icon={GaugeIcon}
        />
        <SummaryTile
          label="Recommendation"
          value={recommendation.label}
          helper="Advisory only; management decision controls the stage"
          tone={recommendation.tone}
          icon={ClipboardCheckIcon}
        />
        <SummaryTile
          label="Task completion"
          value={`${taskCompletionPercentage}%`}
          helper={`${assessment.tasks.length} bid preparation tasks tracked`}
          tone={taskCompletionPercentage === 100 ? "success" : "neutral"}
          icon={CheckCircle2Icon}
        />
        <SummaryTile
          label="Overdue tasks"
          value={overdueTaskCount.toString()}
          helper="Incomplete tasks past their due date"
          tone={overdueTaskCount > 0 ? "danger" : "neutral"}
          icon={AlertTriangleIcon}
        />
      </section>

      <section
        className={cn(
          "rounded-lg border px-4 py-3 shadow-xs",
          getRecommendationStyles(recommendation.tone)
        )}
        aria-label="Bid recommendation"
      >
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold">{recommendation.label}</p>
            <p className="mt-1 text-sm leading-6">{recommendation.helper}</p>
          </div>
          <Badge
            variant="outline"
            className="w-fit rounded-md border-current bg-white/70 font-medium text-current"
          >
            Advisory recommendation
          </Badge>
        </div>
      </section>

      <AssessmentScoreSection
        form={assessmentForm}
        items={watchedItems}
        onSubmit={handleSaveAssessment}
      />

      <ManagementDecisionSection
        form={decisionForm}
        decisionStatus={decisionStatus}
        onSubmit={handleSaveDecision}
      />

      <TaskManagementSection
        tasks={filteredTasks}
        totalTasks={assessment.tasks.length}
        filters={taskFilters}
        today={today}
        completionPercentage={taskCompletionPercentage}
        overdueTaskCount={overdueTaskCount}
        onFiltersChange={setTaskFilters}
        onAddTask={openNewTaskDialog}
        onEditTask={openEditTaskDialog}
        onDeleteTask={handleDeleteTask}
        onTaskOwnerChange={(task, owner) => updateTask(task, { owner })}
        onTaskStatusChange={(task, status) => updateTask(task, { status })}
      />

      <TaskDialog
        open={taskDialogOpen}
        task={editingTask}
        onOpenChange={setTaskDialogOpen}
        onSave={handleSaveTask}
      />

      {toast ? (
        <div
          role={toast.tone === "error" ? "alert" : "status"}
          aria-live={toast.tone === "error" ? "assertive" : "polite"}
          className={cn(
            "fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] items-start gap-3 rounded-lg border bg-white px-4 py-3 text-sm shadow-lg ring-1 ring-zinc-950/5 sm:max-w-sm",
            toast.tone === "success"
              ? "border-emerald-200 text-emerald-900"
              : "border-red-200 text-red-800"
          )}
        >
          {toast.tone === "success" ? (
            <CheckCircle2Icon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-emerald-600"
            />
          ) : (
            <AlertCircleIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-red-600"
            />
          )}
          <span className="font-medium">{toast.message}</span>
        </div>
      ) : null}
    </div>
  )
}

function WorkflowNav({
  opportunityId,
  active,
}: {
  opportunityId: string
  active: "record" | "intake" | "assessment" | "compliance"
}) {
  const items = [
    { id: "record", label: "Record", href: `/opportunities/${opportunityId}` },
    {
      id: "intake",
      label: "Intake Review",
      href: `/opportunities/${opportunityId}/intake-review`,
    },
    {
      id: "assessment",
      label: "Assessment",
      href: `/opportunities/${opportunityId}/assessment`,
    },
    {
      id: "compliance",
      label: "Compliance Review",
      href: `/opportunities/${opportunityId}/compliance-review`,
    },
  ] as const

  return (
    <nav
      aria-label="Opportunity workflow"
      className="mt-3 flex min-w-0 flex-wrap gap-2"
    >
      {items.map((item) => (
        <Button
          key={item.id}
          variant={active === item.id ? "default" : "outline"}
          nativeButton={false}
          className={cn(
            "rounded-lg",
            active === item.id
              ? "bg-slate-950 hover:bg-slate-800"
              : "border-zinc-200 bg-white"
          )}
          aria-current={active === item.id ? "page" : undefined}
          render={<Link href={item.href} />}
        >
          {item.label}
        </Button>
      ))}
    </nav>
  )
}

function HeaderMetric({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="min-w-0 rounded-lg border border-zinc-200 bg-white px-3 py-2 shadow-xs">
      <p className="text-[11px] font-semibold uppercase text-zinc-500">
        {label}
      </p>
      <div className="mt-1 min-w-0 truncate text-sm font-semibold text-zinc-900">
        {children}
      </div>
    </div>
  )
}

function SummaryTile({
  label,
  value,
  helper,
  tone,
  icon: Icon,
}: {
  label: string
  value: string
  helper: string
  tone: "neutral" | "success" | "warning" | "danger"
  icon: typeof GaugeIcon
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
              "mt-2 truncate text-lg font-semibold tracking-normal",
              tone === "success" && "text-emerald-700",
              tone === "warning" && "text-amber-800",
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

function AssessmentScoreSection({
  form,
  items,
  onSubmit,
}: {
  form: UseFormReturn<AssessmentFormValues>
  items: readonly OpportunityAssessmentItem[]
  onSubmit: (values: AssessmentFormValues) => void
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form

  return (
    <section className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="flex min-w-0 flex-col gap-3 border-b border-zinc-200 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-zinc-950">
              Assessment Categories
            </h2>
            <p className="mt-1 text-sm leading-6 text-zinc-500">
              Score each bid/no-bid factor from 0 to 5 and record ownership,
              risk and completion status.
            </p>
          </div>
          <Button
            type="submit"
            className="w-full rounded-lg bg-slate-950 hover:bg-slate-800 sm:w-auto"
          >
            <SaveIcon aria-hidden="true" />
            Save Assessment
          </Button>
        </div>
        {typeof errors.items?.message === "string" ? (
          <div
            role="alert"
            className="border-b border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
          >
            {errors.items.message}
          </div>
        ) : null}
        <Table
          className="min-w-[1180px] table-fixed"
          containerClassName="overflow-auto"
        >
          <TableCaption className="sr-only">
            Bid assessment categories with scores, notes, risk, reviewers and
            completion status.
          </TableCaption>
          <TableHeader className="sticky top-0 z-10">
            <TableRow className="border-zinc-200 bg-zinc-50 hover:bg-zinc-50">
              <TableHead className="w-[230px] px-4 text-xs font-semibold uppercase text-zinc-500">
                Category
              </TableHead>
              <TableHead className="w-[90px] text-xs font-semibold uppercase text-zinc-500">
                Score
              </TableHead>
              <TableHead className="w-[120px] text-xs font-semibold uppercase text-zinc-500">
                Category Score
              </TableHead>
              <TableHead className="w-[135px] text-xs font-semibold uppercase text-zinc-500">
                Risk
              </TableHead>
              <TableHead className="w-[170px] text-xs font-semibold uppercase text-zinc-500">
                Reviewer
              </TableHead>
              <TableHead className="w-[145px] text-xs font-semibold uppercase text-zinc-500">
                Status
              </TableHead>
              <TableHead className="w-[290px] px-4 text-xs font-semibold uppercase text-zinc-500">
                Notes
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {assessmentCategories.map((category, index) => {
              const item = items[index]
              const score = calculateCategoryScore(Number(item?.score) || 0)
              const fieldError = errors.items?.[index]

              return (
                <TableRow
                  key={category.id}
                  className="border-zinc-200 hover:bg-zinc-50/70"
                >
                  <TableCell className="whitespace-normal px-4 py-3">
                    <input
                      type="hidden"
                      value={category.id}
                      {...register(`items.${index}.categoryId`)}
                    />
                    <input
                      type="hidden"
                      {...register(`items.${index}.updatedAt`)}
                    />
                    <div className="min-w-0">
                      <p className="font-medium leading-5 text-zinc-950">
                        {category.label}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">
                        Weight {category.weight}%
                      </p>
                    </div>
                  </TableCell>
                  <TableCell className="py-3 align-top">
                    <Input
                      type="number"
                      min={0}
                      max={5}
                      step={1}
                      aria-label={`Score for ${category.label}`}
                      aria-invalid={Boolean(fieldError?.score)}
                      className="h-8 w-16 bg-white text-center text-sm tabular-nums"
                      {...register(`items.${index}.score`, {
                        valueAsNumber: true,
                      })}
                    />
                    {fieldError?.score?.message ? (
                      <ValidationMessage message={fieldError.score.message} />
                    ) : null}
                  </TableCell>
                  <TableCell className="py-3 align-top">
                    <span className="text-sm font-semibold tabular-nums text-zinc-900">
                      {score}%
                    </span>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                      <div
                        className={cn(
                          "h-full rounded-full",
                          score >= 75 && "bg-emerald-600",
                          score >= 50 && score < 75 && "bg-amber-500",
                          score < 50 && "bg-red-600"
                        )}
                        style={{ width: `${score}%` }}
                      />
                    </div>
                  </TableCell>
                  <TableCell className="py-3 align-top">
                    <Select
                      aria-label={`Risk level for ${category.label}`}
                      className="h-8 text-xs"
                      {...register(`items.${index}.riskLevel`)}
                    >
                      {assessmentRiskLevels.map((riskLevel) => (
                        <option key={riskLevel} value={riskLevel}>
                          {riskLevel}
                        </option>
                      ))}
                    </Select>
                    <Badge
                      variant="outline"
                      className={cn(
                        "mt-1 rounded-md font-medium",
                        riskStyles[item?.riskLevel ?? "Medium"]
                      )}
                    >
                      {item?.riskLevel ?? "Medium"}
                    </Badge>
                  </TableCell>
                  <TableCell className="py-3 align-top">
                    <Select
                      aria-label={`Assigned reviewer for ${category.label}`}
                      className="h-8 text-xs"
                      {...register(`items.${index}.reviewer`)}
                    >
                      {opportunityOwners.map((owner) => (
                        <option key={owner} value={owner}>
                          {owner}
                        </option>
                      ))}
                    </Select>
                  </TableCell>
                  <TableCell className="py-3 align-top">
                    <Select
                      aria-label={`Completion status for ${category.label}`}
                      className="h-8 text-xs"
                      {...register(`items.${index}.status`)}
                    >
                      {assessmentItemStatuses.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </Select>
                    <Badge
                      variant="outline"
                      className={cn(
                        "mt-1 rounded-md font-medium",
                        itemStatusStyles[item?.status ?? "Not Started"]
                      )}
                    >
                      {item?.status ?? "Not Started"}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-normal px-4 py-3 align-top">
                    <Textarea
                      rows={2}
                      aria-label={`Notes for ${category.label}`}
                      className="min-h-16 bg-white text-sm"
                      placeholder="Optional notes"
                      {...register(`items.${index}.notes`)}
                    />
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </form>
    </section>
  )
}

function ManagementDecisionSection({
  form,
  decisionStatus,
  onSubmit,
}: {
  form: UseFormReturn<DecisionFormValues>
  decisionStatus: OpportunityAssessmentRecord["decision"]["status"]
  onSubmit: (values: DecisionFormValues) => void
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form

  return (
    <section className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="flex min-w-0 flex-col gap-3 border-b border-zinc-200 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-zinc-950">
              Management Decision
            </h2>
            <p className="mt-1 text-sm leading-6 text-zinc-500">
              Record the management call separately from the advisory score.
            </p>
          </div>
          <Badge
            variant="outline"
            className={cn("w-fit rounded-md font-medium", decisionStyles[decisionStatus])}
          >
            {decisionStatus}
          </Badge>
        </div>
        <div className="grid min-w-0 gap-3 p-4 lg:grid-cols-[14rem_minmax(0,1fr)_13rem_12rem_auto] lg:items-start">
          <FormField
            id="decision-status"
            label="Decision"
            error={errors.status?.message}
          >
            <Select
              id="decision-status"
              aria-invalid={Boolean(errors.status)}
              aria-describedby={errors.status ? "decision-status-error" : undefined}
              {...register("status")}
            >
              <option value="">Select decision</option>
              {managementDecisionOutcomes.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField
            id="decision-reason"
            label="Decision reason"
            error={errors.reason?.message}
          >
            <Textarea
              id="decision-reason"
              rows={2}
              aria-invalid={Boolean(errors.reason)}
              aria-describedby={errors.reason ? "decision-reason-error" : undefined}
              className="min-h-16 bg-white"
              placeholder="Required management rationale"
              {...register("reason")}
            />
          </FormField>
          <FormField
            id="decision-maker"
            label="Decision maker"
            error={errors.decisionMaker?.message}
          >
            <Select
              id="decision-maker"
              aria-invalid={Boolean(errors.decisionMaker)}
              aria-describedby={
                errors.decisionMaker ? "decision-maker-error" : undefined
              }
              {...register("decisionMaker")}
            >
              {opportunityOwners.map((owner) => (
                <option key={owner} value={owner}>
                  {owner}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField
            id="decision-date"
            label="Decision date"
            error={errors.decisionDate?.message}
          >
            <Input
              id="decision-date"
              type="date"
              aria-invalid={Boolean(errors.decisionDate)}
              aria-describedby={
                errors.decisionDate ? "decision-date-error" : undefined
              }
              className="bg-white"
              {...register("decisionDate")}
            />
          </FormField>
          <div className="flex items-end lg:pt-6">
            <Button
              type="submit"
              className="w-full rounded-lg bg-slate-950 hover:bg-slate-800 lg:w-auto"
            >
              <SaveIcon aria-hidden="true" />
              Save Decision
            </Button>
          </div>
        </div>
      </form>
    </section>
  )
}

function TaskManagementSection({
  tasks,
  totalTasks,
  filters,
  today,
  completionPercentage,
  overdueTaskCount,
  onFiltersChange,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onTaskOwnerChange,
  onTaskStatusChange,
}: {
  tasks: readonly OpportunityAssessmentTask[]
  totalTasks: number
  filters: TaskFilters
  today: Date
  completionPercentage: number
  overdueTaskCount: number
  onFiltersChange: (filters: TaskFilters) => void
  onAddTask: () => void
  onEditTask: (task: OpportunityAssessmentTask) => void
  onDeleteTask: (taskId: string) => void
  onTaskOwnerChange: (task: OpportunityAssessmentTask, owner: OpportunityOwner) => void
  onTaskStatusChange: (task: OpportunityAssessmentTask, status: BidTaskStatus) => void
}) {
  return (
    <section className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs">
      <div className="flex min-w-0 flex-col gap-3 border-b border-zinc-200 px-4 py-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-zinc-950">
            Bid Preparation Tasks
          </h2>
          <p className="mt-1 text-sm leading-6 text-zinc-500">
            Assign work required to prepare the bid once management approves
            pursuit or while review items are being cleared.
          </p>
        </div>
        <div className="grid min-w-0 gap-2 sm:grid-cols-3 xl:min-w-[34rem]">
          <CompactMetric label="Completion" value={`${completionPercentage}%`} />
          <CompactMetric label="Overdue" value={overdueTaskCount.toString()} />
          <CompactMetric label="Showing" value={`${tasks.length}/${totalTasks}`} />
        </div>
      </div>
      <div className="grid min-w-0 gap-2 border-b border-zinc-200 bg-zinc-50 px-4 py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
        <FilterSelect
          label="Owner"
          value={filters.owner}
          onChange={(value) =>
            onFiltersChange({
              ...filters,
              owner: value === "all" ? "all" : (value as OpportunityOwner),
            })
          }
        >
          <option value="all">All owners</option>
          {opportunityOwners.map((owner) => (
            <option key={owner} value={owner}>
              {owner}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect
          label="Priority"
          value={filters.priority}
          onChange={(value) =>
            onFiltersChange({
              ...filters,
              priority: value === "all" ? "all" : (value as BidTaskPriority),
            })
          }
        >
          <option value="all">All priorities</option>
          {bidTaskPriorities.map((priority) => (
            <option key={priority} value={priority}>
              {priority}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect
          label="Status"
          value={filters.status}
          onChange={(value) =>
            onFiltersChange({
              ...filters,
              status: value === "all" ? "all" : (value as BidTaskStatus),
            })
          }
        >
          <option value="all">All statuses</option>
          {bidTaskStatuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </FilterSelect>
        <div className="flex items-end">
          <Button
            type="button"
            className="w-full rounded-lg bg-slate-950 hover:bg-slate-800 md:w-auto"
            onClick={onAddTask}
          >
            <PlusIcon aria-hidden="true" />
            Add Task
          </Button>
        </div>
      </div>
      {tasks.length === 0 ? (
        <div className="flex min-h-48 flex-col items-center justify-center px-4 py-10 text-center">
          <span
            aria-hidden="true"
            className="flex size-10 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500"
          >
            <ClipboardListIcon className="size-5" />
          </span>
          <h3 className="mt-3 text-sm font-semibold text-zinc-950">
            No tasks match the current filters
          </h3>
          <p className="mt-1 max-w-md text-sm leading-6 text-zinc-500">
            Clear a filter or add a new bid preparation task for this
            opportunity.
          </p>
        </div>
      ) : (
        <Table
          className="min-w-[1180px] table-fixed"
          containerClassName="max-h-[620px] overflow-auto"
        >
          <TableCaption className="sr-only">
            Bid preparation tasks with owners, departments, due dates,
            priorities, requirements, status and actions.
          </TableCaption>
          <TableHeader className="sticky top-0 z-10">
            <TableRow className="border-zinc-200 bg-zinc-50 hover:bg-zinc-50">
              <TableHead className="w-[280px] px-4 text-xs font-semibold uppercase text-zinc-500">
                Task
              </TableHead>
              <TableHead className="w-[170px] text-xs font-semibold uppercase text-zinc-500">
                Owner
              </TableHead>
              <TableHead className="w-[135px] text-xs font-semibold uppercase text-zinc-500">
                Department
              </TableHead>
              <TableHead className="w-[170px] text-xs font-semibold uppercase text-zinc-500">
                Requirement
              </TableHead>
              <TableHead className="w-[130px] text-xs font-semibold uppercase text-zinc-500">
                Due Date
              </TableHead>
              <TableHead className="w-[120px] text-xs font-semibold uppercase text-zinc-500">
                Priority
              </TableHead>
              <TableHead className="w-[145px] text-xs font-semibold uppercase text-zinc-500">
                Status
              </TableHead>
              <TableHead className="w-[110px] px-4 text-right text-xs font-semibold uppercase text-zinc-500">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tasks.map((task) => {
              const overdue = isTaskOverdue(task, today)

              return (
                <TableRow
                  key={task.id}
                  className="border-zinc-200 hover:bg-zinc-50/70"
                >
                  <TableCell className="whitespace-normal px-4 py-3">
                    <div className="min-w-0">
                      <p className="font-medium leading-5 text-zinc-950">
                        {task.title}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-zinc-500">
                        {task.description}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell className="py-3">
                    <Select
                      aria-label={`Assign owner for ${task.title}`}
                      className="h-8 text-xs"
                      value={task.owner}
                      onChange={(event) =>
                        onTaskOwnerChange(
                          task,
                          event.currentTarget.value as OpportunityOwner
                        )
                      }
                    >
                      {opportunityOwners.map((owner) => (
                        <option key={owner} value={owner}>
                          {owner}
                        </option>
                      ))}
                    </Select>
                  </TableCell>
                  <TableCell className="py-3 text-sm text-zinc-700">
                    {task.department}
                  </TableCell>
                  <TableCell className="py-3">
                    <span className="block truncate text-sm text-zinc-700">
                      {task.relatedRequirement}
                    </span>
                  </TableCell>
                  <TableCell className="py-3">
                    <div className="flex min-w-0 flex-col items-start gap-1">
                      <span
                        className={cn(
                          "text-sm tabular-nums text-zinc-700",
                          overdue && "font-semibold text-red-700"
                        )}
                      >
                        {formatDate(task.dueDate)}
                      </span>
                      {overdue ? (
                        <Badge
                          variant="outline"
                          className="rounded-md border-red-200 bg-red-50 font-medium text-red-700"
                        >
                          Overdue
                        </Badge>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="py-3">
                    <Badge
                      variant="outline"
                      className={cn(
                        "rounded-md font-medium",
                        priorityStyles[task.priority]
                      )}
                    >
                      {task.priority}
                    </Badge>
                  </TableCell>
                  <TableCell className="py-3">
                    <Select
                      aria-label={`Change status for ${task.title}`}
                      className="h-8 text-xs"
                      value={task.status}
                      onChange={(event) =>
                        onTaskStatusChange(
                          task,
                          event.currentTarget.value as BidTaskStatus
                        )
                      }
                    >
                      {bidTaskStatuses.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </Select>
                    <Badge
                      variant="outline"
                      className={cn(
                        "mt-1 rounded-md font-medium",
                        taskStatusStyles[task.status]
                      )}
                    >
                      {task.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="rounded-md"
                        onClick={() => onEditTask(task)}
                        aria-label={`Edit ${task.title}`}
                      >
                        <PencilIcon aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="rounded-md text-red-700 hover:bg-red-50 hover:text-red-800"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label={`Delete ${task.title}`}
                      >
                        <Trash2Icon aria-hidden="true" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}
    </section>
  )
}

function TaskDialog({
  open,
  task,
  onOpenChange,
  onSave,
}: {
  open: boolean
  task: OpportunityAssessmentTask | null
  onOpenChange: (open: boolean) => void
  onSave: (values: TaskFormValues) => void
}) {
  const {
    register,
    reset,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: getTaskFormValues(task),
  })

  useEffect(() => {
    if (open) {
      reset(getTaskFormValues(task))
    }
  }, [open, reset, task])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={handleSubmit((values) => {
            onSave(values)
            reset(getDefaultTaskValues())
            onOpenChange(false)
          })}
          noValidate
        >
          <DialogHeader className="pr-12">
            <DialogTitle>{task ? "Edit Task" : "Add Task"}</DialogTitle>
            <DialogDescription>
              Capture assignment, due date, priority and the assessment
              requirement this work supports.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="grid min-w-0 gap-3 md:grid-cols-2">
            <FormField
              id="task-title"
              label="Title"
              error={errors.title?.message}
              className="md:col-span-2"
            >
              <Input
                id="task-title"
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? "task-title-error" : undefined}
                placeholder="Request supplier quotations"
                {...register("title")}
              />
            </FormField>
            <FormField
              id="task-description"
              label="Description"
              error={errors.description?.message}
              className="md:col-span-2"
            >
              <Textarea
                id="task-description"
                rows={3}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={
                  errors.description ? "task-description-error" : undefined
                }
                placeholder="Describe the work needed and expected output."
                {...register("description")}
              />
            </FormField>
            <SelectFormField
              id="task-owner"
              label="Owner"
              error={errors.owner?.message}
              registration={register("owner")}
            >
              <option value="Unassigned">Select owner</option>
              {activeOpportunityOwners.map((owner) => (
                <option key={owner} value={owner}>
                  {owner}
                </option>
              ))}
            </SelectFormField>
            <SelectFormField
              id="task-department"
              label="Department"
              error={errors.department?.message}
              registration={register("department")}
            >
              {bidTaskDepartments.map((department) => (
                <option key={department} value={department}>
                  {department}
                </option>
              ))}
            </SelectFormField>
            <FormField
              id="task-due-date"
              label="Due date"
              error={errors.dueDate?.message}
            >
              <Input
                id="task-due-date"
                type="date"
                aria-invalid={Boolean(errors.dueDate)}
                aria-describedby={
                  errors.dueDate ? "task-due-date-error" : undefined
                }
                {...register("dueDate")}
              />
            </FormField>
            <SelectFormField
              id="task-priority"
              label="Priority"
              error={errors.priority?.message}
              registration={register("priority")}
            >
              {bidTaskPriorities.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </SelectFormField>
            <SelectFormField
              id="task-related-requirement"
              label="Related requirement"
              error={errors.relatedRequirement?.message}
              registration={register("relatedRequirement")}
            >
              {assessmentCategories.map((category) => (
                <option key={category.id} value={category.label}>
                  {category.label}
                </option>
              ))}
            </SelectFormField>
            <SelectFormField
              id="task-status"
              label="Status"
              error={errors.status?.message}
              registration={register("status")}
            >
              {bidTaskStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </SelectFormField>
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-lg bg-white"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="rounded-lg bg-slate-950 hover:bg-slate-800"
              disabled={isSubmitting}
            >
              <SaveIcon aria-hidden="true" />
              Save Task
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  children: ReactNode
}) {
  const id = `task-filter-${label.toLowerCase().replace(/\s+/g, "-")}`

  return (
    <div className="min-w-0">
      <Label htmlFor={id} className="mb-1.5 text-xs font-semibold text-zinc-600">
        {label}
      </Label>
      <Select
        id={id}
        value={value}
        className="bg-white"
        onChange={(event) => onChange(event.currentTarget.value)}
      >
        {children}
      </Select>
    </div>
  )
}

function CompactMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-zinc-200 bg-white px-3 py-2">
      <p className="text-[11px] font-semibold uppercase text-zinc-500">
        {label}
      </p>
      <p className="mt-1 truncate text-sm font-semibold tabular-nums text-zinc-900">
        {value}
      </p>
    </div>
  )
}

function FormField({
  id,
  label,
  error,
  className,
  children,
}: {
  id: string
  label: string
  error?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <Label htmlFor={id} className="mb-1.5 text-xs font-semibold text-zinc-600">
        {label}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function SelectFormField({
  id,
  label,
  registration,
  error,
  children,
}: {
  id: string
  label: string
  registration: UseFormRegisterReturn
  error?: string
  children: ReactNode
}) {
  return (
    <FormField id={id} label={label} error={error}>
      <Select
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...registration}
      >
        {children}
      </Select>
    </FormField>
  )
}

function ValidationMessage({ message }: { message: string }) {
  return (
    <p role="alert" className="mt-1.5 text-[11px] font-medium leading-4 text-red-700">
      {message}
    </p>
  )
}

function AssessmentSkeleton() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-col gap-4 border-b border-zinc-200 pb-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0 flex-1">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="mt-3 h-8 w-full max-w-3xl" />
          <Skeleton className="mt-2 h-4 w-full max-w-xl" />
        </div>
        <div className="grid min-w-0 gap-2 sm:grid-cols-2 xl:min-w-[39rem] xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-16 rounded-lg" />
          ))}
        </div>
      </section>
      <div className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-28 rounded-lg" />
        ))}
      </div>
      <Card className="rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
        <CardHeader className="border-b border-zinc-200">
          <Skeleton className="h-5 w-56" />
          <Skeleton className="mt-2 h-4 w-96 max-w-full" />
        </CardHeader>
        <CardContent className="space-y-3 p-4">
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className="h-12 rounded-md" />
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
