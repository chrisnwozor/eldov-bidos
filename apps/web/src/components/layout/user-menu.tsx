"use client";

import { signOut } from "next-auth/react";
import { ChevronDownIcon, LogOutIcon } from "lucide-react";

import type { SignedInUser } from "@/lib/auth/user";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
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

export function UserMenu({ user }: { user: SignedInUser }) {
  const displayName = getUserDisplayName(user);
  const initials = getUserInitials(user);

  async function handleSignOut() {
    // Clear the Auth.js session cookie, then show the public sign-in page.
    await signOut({ redirectTo: "/sign-in" });
  }

  return (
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
  );
}
