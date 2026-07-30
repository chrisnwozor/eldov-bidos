import Link from "next/link"
import {
  ClipboardCheckIcon,
  ClipboardListIcon,
  FileTextIcon,
  SendIcon,
  ShieldCheckIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export type OpportunityWorkflowStep =
  | "record"
  | "intake"
  | "assessment"
  | "compliance"
  | "submission"

const workflowItems = [
  {
    id: "record",
    label: "Record",
    hrefSuffix: "",
    icon: FileTextIcon,
  },
  {
    id: "intake",
    label: "Intake Review",
    hrefSuffix: "/intake-review",
    icon: ClipboardCheckIcon,
  },
  {
    id: "assessment",
    label: "Assessment",
    hrefSuffix: "/assessment",
    icon: ClipboardListIcon,
  },
  {
    id: "compliance",
    label: "Compliance Review",
    hrefSuffix: "/compliance-review",
    icon: ShieldCheckIcon,
  },
  {
    id: "submission",
    label: "Submission",
    hrefSuffix: "/submission",
    icon: SendIcon,
  },
] as const satisfies readonly {
  id: OpportunityWorkflowStep
  label: string
  hrefSuffix: string
  icon: typeof FileTextIcon
}[]

export function OpportunityWorkflowNav({
  opportunityId,
  active,
}: {
  opportunityId: string
  active: OpportunityWorkflowStep
}) {
  return (
    <nav
      aria-label="Opportunity workflow"
      className="mt-3 flex min-w-0 flex-wrap gap-2"
    >
      {workflowItems.map((item) => {
        const Icon = item.icon
        const isActive = active === item.id

        return (
          <Button
            key={item.id}
            variant={isActive ? "default" : "outline"}
            nativeButton={false}
            className={cn(
              "rounded-lg",
              isActive
                ? "bg-slate-950 hover:bg-slate-800"
                : "border-zinc-200 bg-white"
            )}
            aria-current={isActive ? "page" : undefined}
            render={
              <Link href={`/opportunities/${opportunityId}${item.hrefSuffix}`} />
            }
          >
            <Icon aria-hidden="true" />
            {item.label}
          </Button>
        )
      })}
    </nav>
  )
}
