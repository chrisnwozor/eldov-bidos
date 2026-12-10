import { redirect } from "next/navigation"

import { auth } from "@/auth"
import { SignOutButton } from "@/components/profile/sign-out-button"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar"
import {
  getUserDisplayName,
  getUserInitials,
  type SignedInUser,
} from "@/lib/auth/user"

export const dynamic = "force-dynamic"

export default async function ProfilePage() {
  const session = await auth()
  const sessionUser = session?.user
  const email = sessionUser?.email

  if (!sessionUser || !email) {
    redirect("/sign-in")
  }

  const user: SignedInUser = {
    name: sessionUser.name ?? null,
    email,
    image: sessionUser.image ?? null,
  }
  const displayName = getUserDisplayName(user)
  const initials = getUserInitials(user)

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="border-b border-zinc-200 pb-4">
        <p className="text-xs font-semibold uppercase tracking-normal text-amber-700">
          Account
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-normal text-zinc-950 sm:text-[1.9rem]">
          Profile
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">
          These details come from your signed-in Google account. They are
          read-only here.
        </p>
      </section>

      <section className="rounded-md border bg-white p-6 shadow-xs">
        <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar size="lg" className="bg-zinc-100">
            {user.image ? (
              <AvatarImage
                src={user.image}
                alt=""
                referrerPolicy="no-referrer"
              />
            ) : null}
            <AvatarFallback className="bg-zinc-100 text-sm font-semibold text-zinc-700">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-zinc-950">
              {displayName}
            </p>
            <p className="truncate text-sm text-zinc-600">{user.email}</p>
          </div>
        </div>

        <dl className="mt-6 grid gap-4 border-t border-zinc-200 pt-6 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">
              Name
            </dt>
            <dd className="mt-1 text-sm text-zinc-900">
              {user.name ?? "Not set"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">
              Email
            </dt>
            <dd className="mt-1 break-all text-sm text-zinc-900">
              {user.email}
            </dd>
          </div>
        </dl>

        <div className="mt-6 border-t border-zinc-200 pt-6">
          <SignOutButton />
        </div>
      </section>
    </div>
  )
}
