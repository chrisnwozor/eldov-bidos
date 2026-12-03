"use client";

import { Activity, BarChart3, Building2, FileCheck2, FileSignature, Gavel, LayoutDashboard, LogOut, Menu, Settings, Truck, UserCircle, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "./ui";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, adminOnly: false },
  { href: "/companies", label: "Companies", icon: Building2, adminOnly: false },
  { href: "/documents", label: "Compliance vault", icon: FileCheck2, adminOnly: false },
  { href: "/opportunities", label: "Bids & tenders", icon: Gavel, adminOnly: false },
  { href: "/contracts", label: "Contracts", icon: FileSignature, adminOnly: false },
  { href: "/suppliers", label: "Suppliers", icon: Truck, adminOnly: false },
  { href: "/reports", label: "Reports", icon: BarChart3, adminOnly: false },
  { href: "/activity", label: "Activity", icon: Activity, adminOnly: false },
  { href: "/users", label: "Users", icon: Users, adminOnly: true },
  { href: "/settings", label: "Settings", icon: Settings, adminOnly: true },
];

export function AppSidebar({
  orgName,
  userName,
  role,
  logoutAction,
}: {
  orgName: string;
  userName: string;
  role: string;
  logoutAction: () => Promise<void>;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const nav = (
    <nav className="flex h-full flex-col">
      <div className="flex h-14 items-center gap-2 border-b border-white/10 px-4">
        <span className="flex size-7 items-center justify-center rounded bg-gold-500 text-sm font-bold text-navy-950">
          {orgName.charAt(0).toUpperCase()}
        </span>
        <span className="truncate text-sm font-semibold text-white">{orgName} BidOS</span>
      </div>
      <ul className="flex-1 space-y-0.5 p-2">
        {NAV.filter((item) => !item.adminOnly || role === "admin").map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                  active ? "bg-white/10 font-medium text-white" : "text-slate-300 hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon className={cn("size-4", active ? "text-gold-400" : "text-slate-400")} aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="border-t border-white/10 p-2">
        <Link
          href="/account"
          onClick={() => setOpen(false)}
          className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white"
        >
          <UserCircle className="size-4 text-slate-400" aria-hidden />
          <span className="min-w-0">
            <span className="block truncate">{userName}</span>
            <span className="block text-xs capitalize text-slate-400">{role}</span>
          </span>
        </Link>
        <form action={logoutAction}>
          <button
            type="submit"
            className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <LogOut className="size-4 text-slate-400" aria-hidden />
            Sign out
          </button>
        </form>
      </div>
    </nav>
  );

  return (
    <>
      <div className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200 bg-navy-950 px-4 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open navigation"
          className="rounded p-1 text-white hover:bg-white/10"
        >
          <Menu className="size-5" />
        </button>
        <span className="text-sm font-semibold text-white">{orgName} BidOS</span>
      </div>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 bg-navy-950 lg:block">{nav}</aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close navigation" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-navy-950">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close navigation"
              className="absolute right-2 top-3 rounded p-1 text-white hover:bg-white/10"
            >
              <X className="size-5" />
            </button>
            {nav}
          </aside>
        </div>
      ) : null}
    </>
  );
}
