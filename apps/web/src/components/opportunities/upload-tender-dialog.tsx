"use client"

import { useRef, useState } from "react"
import {
  AlertCircleIcon,
  FileIcon,
  InfoIcon,
  Loader2Icon,
  UploadIcon,
  XIcon,
} from "lucide-react"

import type { TenderSource } from "@/lib/mock-data"
import { tenderSources } from "@/lib/mock-data"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"

const acceptedFileTypes = [
  "application/pdf",
  "image/png",
  "image/jpeg",
] as const

const acceptedFileExtensions = [".pdf", ".png", ".jpg", ".jpeg"] as const
const maxFileSizeBytes = 25 * 1024 * 1024

export type CompletedTenderUpload = {
  source: TenderSource
  fileName: string
}

function wait(milliseconds: number) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds))
}

function formatFileSize(size: number) {
  if (size >= 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(1)} MB`
  }

  return `${Math.max(1, Math.round(size / 1024))} KB`
}

function hasAcceptedFileType(file: File) {
  const extension = file.name
    .slice(file.name.lastIndexOf("."))
    .toLowerCase()

  return (
    acceptedFileTypes.includes(
      file.type as (typeof acceptedFileTypes)[number]
    ) ||
    acceptedFileExtensions.includes(
      extension as (typeof acceptedFileExtensions)[number]
    )
  )
}

function getFileValidationMessage(file: File) {
  if (!hasAcceptedFileType(file)) {
    return "Unsupported file type. Select a PDF, PNG or JPEG file."
  }

  if (file.size > maxFileSizeBytes) {
    return "File is larger than 25 MB. Select a smaller tender document."
  }

  return null
}

export function UploadTenderDialog({
  open,
  onOpenChange,
  onUploadComplete,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onUploadComplete: (upload: CompletedTenderUpload) => void
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [source, setSource] = useState<TenderSource>("BPP Procurement Portal")
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [validationMessage, setValidationMessage] = useState<string | null>(
    null
  )

  const uploadUnavailable = selectedFile === null || validationMessage !== null

  function handleFiles(nextFiles: File[]) {
    const [nextFile] = nextFiles

    if (!nextFile) {
      setSelectedFile(null)
      setValidationMessage("No file selected. Choose a PDF, PNG or JPEG file.")
      return
    }

    const nextValidationMessage = getFileValidationMessage(nextFile)

    if (nextValidationMessage) {
      setSelectedFile(null)
      setValidationMessage(nextValidationMessage)
      return
    }

    setSelectedFile(nextFile)
    setValidationMessage(null)
  }

  function resetFileInput() {
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  function removeSelectedFile() {
    setSelectedFile(null)
    setValidationMessage("No file selected. Choose a PDF, PNG or JPEG file.")
    resetFileInput()
  }

  function resetUploadState() {
    setSelectedFile(null)
    setValidationMessage(null)
    setIsDragging(false)
    setIsUploading(false)
    setSource("BPP Procurement Portal")
    resetFileInput()
  }

  function handleOpenChange(nextOpen: boolean) {
    if (isUploading && !nextOpen) {
      return
    }

    if (!nextOpen) {
      resetUploadState()
    }

    onOpenChange(nextOpen)
  }

  async function handleUpload() {
    if (validationMessage) {
      return
    }

    if (!selectedFile) {
      setValidationMessage("No file selected. Choose a PDF, PNG or JPEG file.")
      return
    }

    const nextValidationMessage = getFileValidationMessage(selectedFile)

    if (nextValidationMessage) {
      setValidationMessage(nextValidationMessage)
      setSelectedFile(null)
      resetFileInput()
      return
    }

    setIsUploading(true)
    await wait(1000)
    onUploadComplete({ source, fileName: selectedFile.name })
    resetUploadState()
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl" showCloseButton={!isUploading}>
        <DialogHeader className="pr-12">
          <DialogTitle>Upload Tender</DialogTitle>
          <DialogDescription>
            Stage tender documents for intake review.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <div className="flex gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm leading-6 text-zinc-600">
            <InfoIcon
              aria-hidden="true"
              className="mt-1 size-4 shrink-0 text-zinc-500"
            />
            <p>
              Cloud storage and automated document analysis will be connected
              in a later step.
            </p>
          </div>

          <div>
            <Label htmlFor="upload-source" className="mb-1.5 text-xs text-zinc-600">
              Source
            </Label>
            <Select
              id="upload-source"
              value={source}
              onChange={(event) => setSource(event.target.value as TenderSource)}
              className="h-9"
              disabled={isUploading}
            >
              {tenderSources.map((tenderSource) => (
                <option key={tenderSource} value={tenderSource}>
                  {tenderSource}
                </option>
              ))}
            </Select>
          </div>

          <div
            role="button"
            tabIndex={isUploading ? -1 : 0}
            aria-label="Choose tender file to upload"
            aria-describedby="upload-tender-guidance upload-tender-validation"
            aria-disabled={isUploading}
            onClick={() => {
              if (!isUploading) {
                fileInputRef.current?.click()
              }
            }}
            onKeyDown={(event) => {
              if (!isUploading && (event.key === "Enter" || event.key === " ")) {
                event.preventDefault()
                fileInputRef.current?.click()
              }
            }}
            onDragOver={(event) => {
              event.preventDefault()
              if (!isUploading) {
                setIsDragging(true)
              }
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault()
              setIsDragging(false)

              if (!isUploading) {
                handleFiles(Array.from(event.dataTransfer.files))
              }
            }}
            className={cn(
              "flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-4 py-6 text-center outline-none transition-colors hover:border-amber-400 hover:bg-amber-50/40 focus-visible:ring-3 focus-visible:ring-amber-500/40",
              isDragging && "border-amber-500 bg-amber-50",
              isUploading && "cursor-not-allowed opacity-70"
            )}
          >
            <span
              aria-hidden="true"
              className="flex size-10 items-center justify-center rounded-lg bg-white text-slate-700 shadow-xs ring-1 ring-zinc-200"
            >
              <UploadIcon className="size-5" />
            </span>
            <p className="mt-3 text-sm font-semibold text-zinc-950">
              Drag a tender file here or browse
            </p>
            <p
              id="upload-tender-guidance"
              className="mt-1 max-w-sm text-sm leading-6 text-zinc-500"
            >
              PDF, PNG and JPEG files are accepted. Keep the file under 25 MB.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
              className="sr-only"
              disabled={isUploading}
              onChange={(event) =>
                handleFiles(Array.from(event.currentTarget.files ?? []))
              }
            />
          </div>

          {selectedFile ? (
            <div className="rounded-lg border border-zinc-200 bg-white">
              <div className="border-b border-zinc-200 px-3 py-2 text-xs font-semibold uppercase text-zinc-500">
                Selected file
              </div>
              <div className="flex min-w-0 items-center gap-3 px-3 py-2">
                <FileIcon
                  aria-hidden="true"
                  className="size-4 shrink-0 text-zinc-500"
                />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-zinc-800">
                  {selectedFile.name}
                </span>
                <span className="shrink-0 text-xs tabular-nums text-zinc-500">
                  {formatFileSize(selectedFile.size)}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="rounded-md text-zinc-500 hover:text-zinc-950"
                  aria-label={`Remove ${selectedFile.name}`}
                  onClick={removeSelectedFile}
                  disabled={isUploading}
                >
                  <XIcon aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}

          {validationMessage ? (
            <p
              id="upload-tender-validation"
              role="alert"
              className="flex items-start gap-2 text-sm leading-6 text-red-700"
            >
              <AlertCircleIcon
                aria-hidden="true"
                className="mt-1 size-4 shrink-0"
              />
              {validationMessage}
            </p>
          ) : (
            <span id="upload-tender-validation" className="sr-only">
              No upload validation issues.
            </span>
          )}
        </DialogBody>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            className="rounded-lg bg-white"
            onClick={() => handleOpenChange(false)}
            disabled={isUploading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            className={cn(
              "rounded-lg bg-slate-950 hover:bg-slate-800",
              uploadUnavailable && "opacity-55"
            )}
            aria-disabled={uploadUnavailable || isUploading}
            disabled={isUploading}
            onClick={handleUpload}
          >
            {isUploading ? (
              <Loader2Icon aria-hidden="true" className="animate-spin" />
            ) : (
              <UploadIcon aria-hidden="true" />
            )}
            {isUploading ? "Uploading" : "Upload Tender"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
