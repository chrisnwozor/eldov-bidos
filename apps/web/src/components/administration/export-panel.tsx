import { DownloadIcon, FileSpreadsheetIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { exportDatasets } from "@/lib/admin/export-datasets"

const datasetDescriptions: Record<string, string> = {
  opportunities:
    "Every opportunity with its active or archived status, stage, deadline and estimated value.",
  "compliance-documents":
    "The compliance vault: document type, certificate, issue and expiry dates, and live status.",
  suppliers: "All suppliers with category, status, rating and linked opportunities.",
  contracts:
    "All contracts with agency, number, value, start and end date, and status.",
  "contract-milestones":
    "Every payment milestone with its contract, due date, amount and paid date.",
}

export function ExportPanel() {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Card className="min-w-0 gap-0 rounded-lg border border-zinc-200 bg-white py-0 shadow-xs ring-0">
        <CardHeader className="border-b border-zinc-200 px-4 py-4">
          <CardTitle className="text-base font-semibold tracking-normal text-zinc-950">
            Data export
          </CardTitle>
          <CardDescription className="mt-1 text-sm leading-6 text-zinc-500">
            Download the shared PostgreSQL data as CSV. Dates use yyyy-mm-dd and
            contract money uses major units with its currency. Each download
            writes one event to the activity log.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <ul className="divide-y divide-zinc-200">
            {exportDatasets.map((dataset) => (
              <li
                key={dataset.id}
                className="flex min-w-0 flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"
                  >
                    <FileSpreadsheetIcon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900">
                      {dataset.label}
                    </p>
                    <p className="mt-0.5 text-xs leading-5 text-zinc-500">
                      {datasetDescriptions[dataset.id]}
                    </p>
                  </div>
                </div>
                <a
                  href={`/api/admin/exports/${dataset.id}`}
                  download
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "w-full shrink-0 sm:w-auto"
                  )}
                  aria-label={`Download ${dataset.label} as CSV`}
                >
                  <DownloadIcon aria-hidden="true" className="size-4" />
                  Download CSV
                </a>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm leading-6 text-zinc-600">
        Exports read the shared database. When the app runs in local demo mode
        without a reachable database, a download returns a generic server error
        and no file.
      </p>
    </div>
  )
}
