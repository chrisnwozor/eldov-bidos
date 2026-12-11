import { redirect } from "next/navigation"

import { auth } from "@/auth"
import { AdministrationClient } from "@/components/administration/administration-client"
import { getAdminEmails, isAdminEmail } from "@/lib/auth/admin"
import { getAllowedEmails, normalizeEmail } from "@/lib/auth/allow-list"

export const dynamic = "force-dynamic"

/**
 * Administrator area.
 *
 * The proxy and the app layout already check the session. This page checks
 * ADMIN_EMAILS again, so a non-administrator session can never render the
 * allow-list, the audit trail or the export controls.
 */
export default async function AdministrationPage() {
  const session = await auth()
  const email = normalizeEmail(session?.user?.email)
  const adminEmails = getAdminEmails()

  if (!email || !isAdminEmail(email, adminEmails)) {
    redirect("/access-denied")
  }

  const users = getAllowedEmails().map((allowedEmail) => ({
    email: allowedEmail,
    isAdmin: isAdminEmail(allowedEmail, adminEmails),
  }))

  return <AdministrationClient users={users} currentEmail={email} />
}
