"use client"

import type { CSSProperties, ReactNode } from "react"

import { AppHeader } from "@/components/layout/app-header"
import { AppSidebar } from "@/components/layout/app-sidebar"
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider>
      <SidebarProvider
        defaultOpen
        className="bg-zinc-100"
        style={
          {
            "--sidebar-width": "15.5rem",
            "--sidebar-width-icon": "4.5rem",
          } as CSSProperties
        }
      >
        <AppSidebar />
        <SidebarInset className="min-h-svh min-w-0 bg-zinc-100">
          <AppHeader />
          <div className="flex min-w-0 flex-1 flex-col px-4 py-4 sm:px-6 lg:px-8">
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
