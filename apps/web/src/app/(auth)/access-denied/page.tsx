import { ShieldXIcon } from "lucide-react"

import { signIn } from "@/auth"
import { Button } from "@/components/ui/button"

type AccessDeniedPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function AccessDeniedPage({
  searchParams,
}: AccessDeniedPageProps) {
  const params = await searchParams
  const rawError = params.error
  const error = Array.isArray(rawError) ? rawError[0] : rawError
  const isAccessDenied = error === undefined || error === "AccessDenied"

  async function tryAnotherAccount() {
    "use server"

    await signIn("google", { redirectTo: "/" }, { prompt: "select_account" })
  }

  return (
    <div>
      <span className="flex size-11 items-center justify-center rounded-full bg-amber-50 text-amber-700">
        <ShieldXIcon aria-hidden="true" className="size-5" />
      </span>
      <p className="mt-4 text-xs font-semibold uppercase tracking-normal text-amber-700">
        {isAccessDenied ? "Access denied" : "Sign-in failed"}
      </p>
      <h1 className="mt-1 text-2xl font-semibold tracking-normal text-zinc-950">
        {isAccessDenied
          ? "This account is not approved"
          : "We could not complete sign-in"}
      </h1>
      <p className="mt-2 text-sm leading-6 text-zinc-600">
        {isAccessDenied
          ? "Your Google account is not on the Eldov BidOS allow-list. Ask a workspace administrator to add your email address, then sign in again."
          : "Google sign-in did not finish. Try again. If the problem continues, contact a workspace administrator."}
      </p>
      <form action={tryAnotherAccount} className="mt-6">
        <Button type="submit" variant="outline" className="h-10 w-full rounded-lg">
          Try another Google account
        </Button>
      </form>
    </div>
  )
}
