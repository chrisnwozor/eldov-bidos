import { Badge } from "@/components/ui/badge"

type SectionPlaceholderProps = {
  title: string
  description: string
}

export function SectionPlaceholder({
  title,
  description,
}: SectionPlaceholderProps) {
  return (
    <section className="rounded-md border bg-white p-6 shadow-xs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-xl font-semibold tracking-normal text-zinc-950">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-6 text-zinc-600">{description}</p>
        </div>
        <Badge variant="outline" className="rounded-md border-zinc-300">
          Shell route
        </Badge>
      </div>
    </section>
  )
}
