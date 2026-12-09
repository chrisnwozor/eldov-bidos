"use client"

import Image from "next/image"
import type { ReactNode } from "react"
import { useRef, useState } from "react"
import {
  ExpandIcon,
  FileImageIcon,
  Maximize2Icon,
  MinusIcon,
  PlusIcon,
} from "lucide-react"

import type { IntakeReviewDocument } from "@/lib/data"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

const uploadDateFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "2-digit",
  month: "short",
  year: "numeric",
})

function formatUploadDate(date: string) {
  return uploadDateFormatter.format(new Date(`${date}T00:00:00`))
}

export function DocumentPreviewPanel({
  documentMeta,
}: {
  documentMeta: IntakeReviewDocument
}) {
  const previewRef = useRef<HTMLDivElement | null>(null)
  const [zoom, setZoom] = useState(100)
  const hasPreview = documentMeta.previewPath.trim().length > 0

  function zoomIn() {
    setZoom((currentZoom) => Math.min(currentZoom + 15, 175))
  }

  function zoomOut() {
    setZoom((currentZoom) => Math.max(currentZoom - 15, 70))
  }

  function fitToWidth() {
    setZoom(100)
  }

  async function openFullScreen() {
    if (!previewRef.current?.requestFullscreen) {
      return
    }

    await previewRef.current.requestFullscreen()
  }

  return (
    <Card className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0 xl:sticky xl:top-24">
      <CardHeader className="border-b border-zinc-200 px-4 py-3">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="flex min-w-0 items-center gap-2 text-base font-semibold tracking-normal text-zinc-950">
              <FileImageIcon
                aria-hidden="true"
                className="size-4 shrink-0 text-slate-600"
              />
              Document Preview
            </CardTitle>
            <CardDescription className="mt-1 text-sm text-zinc-500">
              Attached tender document
            </CardDescription>
          </div>
          {hasPreview && documentMeta.pageCount > 0 ? (
            <span className="shrink-0 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs font-medium tabular-nums text-zinc-600">
              Page 1 of {documentMeta.pageCount}
            </span>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="min-w-0 space-y-3 px-4 pb-4">
        <dl className="grid min-w-0 gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs sm:grid-cols-2">
          <PreviewMeta
            label="Filename"
            value={documentMeta.fileName || "Not attached"}
          />
          <PreviewMeta
            label="File type"
            value={documentMeta.fileType || "Not available"}
          />
          <PreviewMeta
            label="Upload source"
            value={documentMeta.uploadSource || "Not available"}
          />
          <PreviewMeta
            label="Uploaded date"
            value={
              documentMeta.uploadedDate
                ? formatUploadDate(documentMeta.uploadedDate)
                : "Not available"
            }
          />
        </dl>

        {hasPreview ? (
          <>
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white px-2 py-2">
          <div className="flex min-w-0 items-center gap-1">
            <DocumentToolButton label="Zoom out" onClick={zoomOut}>
              <MinusIcon aria-hidden="true" />
            </DocumentToolButton>
            <span className="w-14 text-center text-xs font-semibold tabular-nums text-zinc-700">
              {zoom}%
            </span>
            <DocumentToolButton label="Zoom in" onClick={zoomIn}>
              <PlusIcon aria-hidden="true" />
            </DocumentToolButton>
          </div>
          <div className="flex min-w-0 items-center gap-1">
            <DocumentToolButton label="Fit to width" onClick={fitToWidth}>
              <ExpandIcon aria-hidden="true" />
            </DocumentToolButton>
            <DocumentToolButton
              label="Open full screen"
              onClick={() => {
                void openFullScreen()
              }}
            >
              <Maximize2Icon aria-hidden="true" />
            </DocumentToolButton>
          </div>
        </div>

        <div
          ref={previewRef}
          className="min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 p-3"
        >
          <div className="max-h-[58svh] min-h-[360px] min-w-0 overflow-auto rounded-md bg-zinc-200 p-3 lg:max-h-[calc(100svh-25rem)] xl:max-h-[calc(100svh-22rem)]">
            <Image
              src={documentMeta.previewPath}
              width={1124}
              height={1600}
              alt={`Preview of ${documentMeta.fileName || "the tender document"}`}
              priority
              className="mx-auto h-auto max-w-none rounded-sm border border-zinc-300 bg-white shadow-sm"
              style={{ width: `${zoom}%` }}
              sizes="(max-width: 1024px) 100vw, 45vw"
            />
          </div>
          <p className="mt-2 text-center text-xs font-medium text-zinc-600">
            Page 1 of {documentMeta.pageCount}
          </p>
        </div>
          </>
        ) : (
          <div className="flex min-h-[240px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-zinc-300 bg-zinc-50 p-6 text-center">
            <FileImageIcon
              aria-hidden="true"
              className="size-7 text-zinc-400"
            />
            <p className="text-sm font-medium text-zinc-700">
              No document preview available
            </p>
            <p className="max-w-xs text-xs leading-5 text-zinc-500">
              This opportunity has no attached tender document. Upload one from
              the Opportunities page to review it here.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function PreviewMeta({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="font-semibold uppercase text-zinc-500">{label}</dt>
      <dd className="mt-1 truncate font-medium text-zinc-800">{value}</dd>
    </div>
  )
}

function DocumentToolButton({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="rounded-md text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
            aria-label={label}
            onClick={onClick}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
