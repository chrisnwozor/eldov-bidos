"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BellIcon, ChevronDownIcon, SearchIcon } from "lucide-react";

import { getNavigationItem } from "@/lib/navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { SidebarTrigger } from "@/components/ui/sidebar";

export function AppHeader() {
  const pathname = usePathname();
  const currentItem = getNavigationItem(pathname);

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 px-4 shadow-sm backdrop-blur supports-backdrop-filter:bg-white/85 sm:px-6 lg:px-8">
      <div className="flex min-h-16 w-full min-w-0 flex-col gap-2 py-3 md:flex-row md:items-center">
        <div className="flex min-w-0 items-center gap-3 md:flex-1">
          <SidebarTrigger
            className="text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
            aria-label="Toggle navigation sidebar"
          />
          <div className="hidden min-w-0 md:block">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink
                    render={<Link href="/" />}
                    className="text-zinc-500"
                  >
                    Operations
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage className="text-zinc-900">
                    {currentItem.title}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </div>
        <div className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 md:flex md:w-auto md:flex-1 md:justify-end">
          <div
            role="search"
            className="relative flex min-w-0 items-center md:flex-1 md:max-w-md"
          >
            <label htmlFor="global-search" className="sr-only">
              Search Eldov BidOS
            </label>
            <SearchIcon
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 size-4 text-zinc-400"
            />
            <Input
              id="global-search"
              type="search"
              placeholder="Search tenders, agencies, suppliers"
              className="h-9 min-w-0 rounded-lg border-zinc-200 bg-white pl-8 text-sm shadow-xs"
            />
          </div>
          <Button
            variant="outline"
            size="icon-lg"
            aria-label="View notifications"
            className="relative rounded-lg border-zinc-200 bg-white"
          >
            <BellIcon aria-hidden="true" />
            <span className="absolute right-2 top-2 size-1.5 rounded-full bg-red-600" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  className="h-10 rounded-lg px-2 hover:bg-zinc-100"
                  aria-label="Open user profile menu"
                />
              }
            >
              <Avatar size="sm" className="bg-zinc-100">
                <AvatarFallback className="bg-zinc-100 text-[11px] font-semibold text-zinc-700">
                  AO
                </AvatarFallback>
              </Avatar>
              <span className="hidden min-w-0 text-left sm:block">
                <span className="block max-w-28 truncate text-sm font-medium text-zinc-900">
                  Amina Ops
                </span>
                <span className="block max-w-28 truncate text-xs text-zinc-500">
                  Bid Manager
                </span>
              </span>
              <ChevronDownIcon
                aria-hidden="true"
                className="hidden size-4 text-zinc-500 sm:block"
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 rounded-lg">
              <DropdownMenuGroup>
                <DropdownMenuLabel>
                  <span className="block text-sm font-medium text-zinc-900">
                    Amina Ops
                  </span>
                  <span className="block text-xs font-normal text-zinc-500">
                    Eldov Procurement Team
                  </span>
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Profile</DropdownMenuItem>
              <DropdownMenuItem>Workspace Settings</DropdownMenuItem>
              <DropdownMenuItem>Support</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
