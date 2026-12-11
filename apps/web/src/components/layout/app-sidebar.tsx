"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import {
  getVisibleNavigationItems,
  isNavigationItemActive,
} from "@/lib/navigation"
import { cn } from "@/lib/utils"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar"

export function AppSidebar({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname()
  const visibleNavigationItems = getVisibleNavigationItems(isAdmin)

  return (
    <Sidebar
      collapsible="icon"
      className="border-r border-white/10 bg-sidebar shadow-[1px_0_0_rgba(255,255,255,0.04)]"
      aria-label="Eldov BidOS primary navigation"
    >
      <SidebarHeader className="px-3 py-3 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-2">
        <Link
          href="/"
          className="flex min-h-11 w-full items-center gap-3 rounded-lg px-1.5 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-sm font-semibold tracking-normal text-white shadow-sm"
          >
            EB
          </span>
          <span className="min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="block truncate text-sm font-semibold leading-5 text-white">
              Eldov BidOS
            </span>
            <span className="block truncate text-[11px] leading-4 text-slate-300">
              Govt Bid Operations
            </span>
          </span>
        </Link>
      </SidebarHeader>
      <SidebarSeparator className="mx-3 bg-white/10 group-data-[collapsible=icon]:mx-4" />
      <SidebarContent className="px-2 py-3 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-0">
        <SidebarGroup className="p-0">
          <SidebarGroupLabel className="px-3 text-[11px] uppercase tracking-normal text-slate-400">
            Workspace
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {visibleNavigationItems.map((item) => {
                const isActive = isNavigationItemActive(pathname, item.href)
                const Icon = item.icon

                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={isActive}
                      tooltip={item.title}
                      render={
                        <Link
                          href={item.href}
                          aria-current={isActive ? "page" : undefined}
                        />
                      }
                      className={cn(
                        "relative h-9 rounded-lg px-3 text-slate-300 hover:bg-white/10 hover:text-white focus-visible:ring-white/30 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-2",
                        isActive &&
                          "bg-white/10 text-white before:absolute before:left-0 before:top-2 before:h-5 before:w-0.5 before:rounded-full before:bg-amber-400 group-data-[collapsible=icon]:before:-left-2"
                      )}
                    >
                      <Icon
                        className={cn(
                          "text-slate-400",
                          isActive && "text-amber-300"
                        )}
                      />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="px-3 pb-4 group-data-[collapsible=icon]:hidden">
        <div className="rounded-lg border border-white/10 bg-white/[0.04] p-3 shadow-sm">
          <p className="text-[11px] font-medium uppercase tracking-normal text-slate-400">
            Current Workspace
          </p>
          <p className="mt-1 truncate text-sm font-medium text-white">
            Eldov Procurement Team
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            Abuja operations desk
          </p>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
