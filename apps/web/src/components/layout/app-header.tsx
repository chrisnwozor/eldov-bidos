"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  BellIcon,
  ChevronDownIcon,
  LogOutIcon,
  SearchIcon,
} from "lucide-react";

import { getNavigationItem } from "@/lib/navigation";
import type { SignedInUser } from "@/lib/auth/user";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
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

function getUserDisplayName(user: SignedInUser): string {
  const name = user.name?.trim();

  return name && name.length > 0 ? name : user.email;
}

function getUserInitials(user: SignedInUser): string {
  const source = user.name?.trim() || user.email;
  const parts = source.split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return "?";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0].slice(0, 1)}${parts[parts.length - 1].slice(0, 1)}`.toUpperCase();
}

export function AppHeader({ user }: { user: SignedInUser }) {
  const pathname = usePathname();
  const currentItem = getNavigationItem(pathname);
  const displayName = getUserDisplayName(user);
  const initials = getUserInitials(user);

  async function handleSignOut() {
    // Clear the Auth.js session cookie, then show the public sign-in page.
    await signOut({ redirectTo: "/sign-in" });
  }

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
                {user.image ? (
                  <AvatarImage
                    src={user.image}
                    alt=""
                    referrerPolicy="no-referrer"
                  />
                ) : null}
                <AvatarFallback className="bg-zinc-100 text-[11px] font-semibold text-zinc-700">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="hidden min-w-0 text-left sm:block">
                <span className="block max-w-40 truncate text-sm font-medium text-zinc-900">
                  {displayName}
                </span>
                <span className="block max-w-40 truncate text-xs text-zinc-500">
                  {user.email}
                </span>
              </span>
              <ChevronDownIcon
                aria-hidden="true"
                className="hidden size-4 text-zinc-500 sm:block"
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 rounded-lg">
              <DropdownMenuGroup>
                <DropdownMenuLabel>
                  <span className="block truncate text-sm font-medium text-zinc-900">
                    {displayName}
                  </span>
                  <span className="block truncate text-xs font-normal text-zinc-500">
                    {user.email}
                  </span>
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Profile</DropdownMenuItem>
              <DropdownMenuItem>Workspace Settings</DropdownMenuItem>
              <DropdownMenuItem>Support</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                className="gap-2"
                onClick={() => {
                  void handleSignOut();
                }}
              >
                <LogOutIcon aria-hidden="true" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
