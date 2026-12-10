import type { ReactNode } from "react"

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-zinc-100 px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-3 border-b border-zinc-200 pb-5">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-950 text-sm font-semibold text-white shadow-sm"
          >
            EB
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-zinc-950">
              Eldov BidOS
            </span>
            <span className="block truncate text-xs text-zinc-500">
              Govt Bid Operations
            </span>
          </span>
        </div>
        {children}
      </div>
    </main>
  )
}
