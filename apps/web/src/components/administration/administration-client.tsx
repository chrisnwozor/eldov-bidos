"use client"

import { useState } from "react"
import {
  ActivityIcon,
  DownloadIcon,
  ServerIcon,
  UsersIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { ActivityPanel } from "@/components/administration/activity-panel"
import { ExportPanel } from "@/components/administration/export-panel"
import { SystemStatusPanel } from "@/components/administration/system-status-panel"
import {
  UsersPanel,
  type AdminUser,
} from "@/components/administration/users-panel"

const adminTabs = [
  { id: "activity", label: "Activity", icon: ActivityIcon },
  { id: "users", label: "Users", icon: UsersIcon },
  { id: "export", label: "Data export", icon: DownloadIcon },
  { id: "system", label: "System status", icon: ServerIcon },
] as const

type AdminTabId = (typeof adminTabs)[number]["id"]

type AdministrationClientProps = {
  users: readonly AdminUser[]
  currentEmail: string
}

export function AdministrationClient({
  users,
  currentEmail,
}: AdministrationClientProps) {
  const [activeTab, setActiveTab] = useState<AdminTabId>("activity")

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-col gap-3 border-b border-zinc-200 pb-4">
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-normal text-amber-700">
              Administration
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-normal text-zinc-950 sm:text-[1.9rem]">
              Workspace administration
            </h1>
          </div>
          <Badge
            variant="outline"
            className="w-fit rounded-md border-amber-300 bg-amber-50 font-medium text-amber-800"
          >
            Administrator
          </Badge>
        </div>
        <p className="max-w-3xl text-sm leading-6 text-zinc-600">
          Review the audit trail, the approved user list, CSV exports and the
          system status. This area is available only to addresses in
          ADMIN_EMAILS.
        </p>
        <p className="truncate text-xs text-zinc-500">Signed in as {currentEmail}</p>
      </section>

      <div
        role="tablist"
        aria-label="Administration sections"
        className="-mx-1 flex min-w-0 gap-1 overflow-x-auto border-b border-zinc-200 px-1"
      >
        {adminTabs.map((tab) => {
          const Icon = tab.icon
          const isActive = tab.id === activeTab

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`admin-tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`admin-panel-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex h-10 shrink-0 items-center gap-1.5 border-b-2 px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-amber-200",
                isActive
                  ? "border-amber-500 text-zinc-950"
                  : "border-transparent text-zinc-500 hover:border-zinc-300 hover:text-zinc-800"
              )}
            >
              <Icon aria-hidden="true" className="size-4" />
              {tab.label}
            </button>
          )
        })}
      </div>

      <div
        role="tabpanel"
        id={`admin-panel-${activeTab}`}
        aria-labelledby={`admin-tab-${activeTab}`}
        className="min-w-0"
      >
        {activeTab === "activity" ? <ActivityPanel /> : null}
        {activeTab === "users" ? (
          <UsersPanel users={users} currentEmail={currentEmail} />
        ) : null}
        {activeTab === "export" ? <ExportPanel /> : null}
        {activeTab === "system" ? <SystemStatusPanel /> : null}
      </div>
    </div>
  )
}
