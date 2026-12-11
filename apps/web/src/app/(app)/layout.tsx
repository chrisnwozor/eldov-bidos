import type { ReactNode } from "react"
import { redirect } from "next/navigation"

import { auth } from "@/auth"
import { AppShell } from "@/components/layout/app-shell"
import { getAdminEmails, isAdminEmail } from "@/lib/auth/admin"
import { getAllowedEmails, isEmailAllowed } from "@/lib/auth/allow-list"

// Every page in this group renders per request: the shell shows the signed-in
// user and the proxy already rejects anonymous requests.
export const dynamic = "force-dynamic"

export default async function AppLayout({
  children,
}: {
  children: ReactNode
}) {
  const session = await auth()
  const email = session?.user?.email ?? null
  const supportEmail = process.env.SUPPORT_EMAIL?.trim() ?? ""

  // Defense in depth: proxy.ts blocks anonymous requests, and this layout
  // checks the session and the allow-list again before rendering any page.
  if (!email || !isEmailAllowed(email, getAllowedEmails())) {
    redirect("/sign-in")
  }

  const isAdmin = isAdminEmail(email, getAdminEmails())

  return (
    <AppShell
      user={{
        name: session?.user?.name ?? null,
        email,
        image: session?.user?.image ?? null,
      }}
      supportEmail={supportEmail.length > 0 ? supportEmail : null}
      isAdmin={isAdmin}
    >
      {children}
    </AppShell>
  )
}
