import { PlusIcon, UploadIcon } from "lucide-react";

import { AttentionPanel } from "@/components/dashboard/attention-panel";
import { MetricCard } from "@/components/dashboard/metric-card";
import { OpportunitiesTable } from "@/components/dashboard/opportunities-table";
import { Button } from "@/components/ui/button";
import {
  activeOpportunities,
  complianceAttentionItems,
  dashboardMetrics,
  deadlineAttentionItems,
} from "@/lib/mock-data";

export default function Home() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-col gap-4 border-b border-zinc-200 pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-normal text-amber-700">
            Overview dashboard
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-normal text-zinc-950 sm:text-[1.9rem]">
            Bid Operations
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">
            Monitor active tenders, compliance readiness, approval queues, and
            deadline risk from one operations workspace.
          </p>
        </div>
        <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:flex-row">
          <Button className="w-full rounded-lg bg-slate-950 hover:bg-slate-800 sm:w-auto">
            <PlusIcon aria-hidden="true" />
            Add Opportunity
          </Button>
          <Button variant="outline" className="w-full rounded-lg bg-white sm:w-auto">
            <UploadIcon aria-hidden="true" />
            Upload Tender
          </Button>
        </div>
      </section>

      <section
        aria-label="Bid operations metrics"
        className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        {dashboardMetrics.map((metric) => (
          <MetricCard key={metric.id} metric={metric} />
        ))}
      </section>

      <OpportunitiesTable opportunities={activeOpportunities} />

      <section className="grid min-w-0 gap-4 xl:grid-cols-2">
        <AttentionPanel
          title="Deadline Attention"
          description="Urgent tender milestones needing action."
          items={deadlineAttentionItems}
          variant="deadline"
        />
        <AttentionPanel
          title="Compliance Attention"
          description="Document issues that can block submissions."
          items={complianceAttentionItems}
          variant="compliance"
        />
      </section>
    </div>
  );
}
