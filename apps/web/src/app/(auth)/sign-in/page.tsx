import { LogInIcon } from "lucide-react"

import { signIn } from "@/auth"
import { Button } from "@/components/ui/button"

type SignInPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * Only same-origin relative paths are accepted. This prevents the
 * `callbackUrl` query parameter from becoming an open redirect.
 */
function safeRedirectPath(value: string | undefined): string {
  if (!value) {
    return "/"
  }

  try {
    const base = "http://localhost"
    const url = new URL(value, base)

    if (url.origin !== base) {
      return "/"
    }

    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return "/"
  }
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const params = await searchParams
  const rawCallbackUrl = params.callbackUrl
  const callbackUrl = Array.isArray(rawCallbackUrl)
    ? rawCallbackUrl[0]
    : rawCallbackUrl
  const redirectTo = safeRedirectPath(callbackUrl)

  async function signInWithGoogle() {
    "use server"

    await signIn("google", { redirectTo })
  }

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-normal text-amber-700">
        Restricted workspace
      </p>
      <h1 className="mt-1 text-2xl font-semibold tracking-normal text-zinc-950">
        Sign in to continue
      </h1>
      <p className="mt-2 text-sm leading-6 text-zinc-600">
        Use an approved Google account. Access is limited to the email addresses
        on the workspace allow-list.
      </p>
      <form action={signInWithGoogle} className="mt-6">
        <Button
          type="submit"
          className="h-10 w-full rounded-lg bg-slate-950 hover:bg-slate-800"
        >
          <LogInIcon aria-hidden="true" />
          Continue with Google
        </Button>
      </form>
      <p className="mt-4 text-xs leading-5 text-zinc-500">
        Eldov BidOS never sees your Google password. Only your name, email
        address and profile photo are used.
      </p>
    </div>
  )
}
