import type { LucideIcon } from "lucide-react"
import {
  BriefcaseBusinessIcon,
  Building2Icon,
  ChartNoAxesColumnIcon,
  CheckSquare2Icon,
  FileSignatureIcon,
  LayoutDashboardIcon,
  Settings2Icon,
  ShieldCheckIcon,
} from "lucide-react"

export type NavigationItem = {
  title: string
  href: string
  icon: LucideIcon
  description: string
  /** True when only administrators may see or open the item. */
  adminOnly?: boolean
}

export const navigationItems = [
  {
    title: "Overview",
    href: "/",
    icon: LayoutDashboardIcon,
    description: "Bid operations command view",
  },
  {
    title: "Opportunities",
    href: "/opportunities",
    icon: BriefcaseBusinessIcon,
    description: "Tender pipeline and qualification",
  },
  {
    title: "Compliance",
    href: "/compliance",
    icon: ShieldCheckIcon,
    description: "Document and eligibility readiness",
  },
  {
    title: "Tasks",
    href: "/tasks",
    icon: CheckSquare2Icon,
    description: "Team assignments and approvals",
  },
  {
    title: "Suppliers",
    href: "/suppliers",
    icon: Building2Icon,
    description: "Vendor and partner coordination",
  },
  {
    title: "Contracts",
    href: "/contracts",
    icon: FileSignatureIcon,
    description: "Award and contract records",
  },
  {
    title: "Reports",
    href: "/reports",
    icon: ChartNoAxesColumnIcon,
    description: "Procurement performance reporting",
  },
  {
    title: "Administration",
    href: "/administration",
    icon: Settings2Icon,
    description: "Audit trail, access list, exports and system status",
    adminOnly: true,
  },
] as const satisfies readonly NavigationItem[]

/** Sidebar destinations for the signed-in user. */
export function getVisibleNavigationItems(
  isAdmin: boolean
): readonly NavigationItem[] {
  return navigationItems.filter(
    (item) => isAdmin || !("adminOnly" in item && item.adminOnly === true)
  )
}

export function isNavigationItemActive(pathname: string, href: string) {
  if (href === "/") {
    return pathname === href
  }

  return pathname === href || pathname.startsWith(`${href}/`)
}

export function getNavigationItem(pathname: string) {
  return (
    navigationItems.find((item) => isNavigationItemActive(pathname, item.href)) ??
    navigationItems[0]
  )
}

// Account pages live in the app shell but are not sidebar destinations.
const supplementalPageTitles: Record<string, string> = {
  "/profile": "Profile",
}

export function getPageTitle(pathname: string) {
  return supplementalPageTitles[pathname] ?? getNavigationItem(pathname).title
}

export const sectionNavigationItems = navigationItems.filter(
  (item) => item.href !== "/"
)
