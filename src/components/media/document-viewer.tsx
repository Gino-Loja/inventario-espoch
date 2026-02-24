"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  IconFileText,
  IconExternalLink,
  IconDownload,
  IconX,
  IconLoader2,
} from "@tabler/icons-react"

type DocumentViewerProps = {
  documentKey: string | null | undefined
  label?: string
  className?: string
}

type DocumentViewerEditableProps = DocumentViewerProps & {
  onRemove: () => void
}

function getDocumentUrl(key: string): string {
  if (key.startsWith("/api/files/")) {
    return key
  }
  try {
    const urlObj = new URL(key, "http://localhost")
    if (urlObj.pathname.startsWith("/items/") || urlObj.pathname.startsWith("/documents/") || urlObj.pathname.startsWith("/assets/")) {
      return `/api/files${urlObj.pathname}`
    }
  } catch {
    // key is not a URL, treat as bucket/key format
  }
  return `/api/files/${key}`
}

function getFileName(key: string): string {
  return key.split("/").pop() ?? key
}

function DocumentPreview({ 
  documentKey, 
  label = "Documento",
  onOpenViewer,
  onRemove,
  className 
}: DocumentViewerProps & { 
  onOpenViewer: () => void
  onRemove?: () => void 
}) {
  if (!documentKey) {
    return (
      <p className="text-muted-foreground text-sm italic">
        Sin documento
      </p>
    )
  }

  const documentUrl = getDocumentUrl(documentKey)
  const fileName = getFileName(documentKey)

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <button
        type="button"
        onClick={onOpenViewer}
        className="focus:ring-ring hover:bg-muted/50 flex items-center gap-3 rounded-lg border p-3 transition-colors focus:outline-none focus:ring-2"
      >
        <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-md">
          <IconFileText size={20} />
        </div>
        <div className="flex flex-col items-start text-left">
          <span className="text-sm font-medium">{label}</span>
          <span className="text-muted-foreground text-xs">{fileName}</span>
        </div>
      </button>

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon-sm"
          asChild
        >
          <a
            href={documentUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Abrir en nueva pestaña"
          >
            <IconExternalLink size={16} />
          </a>
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          asChild
        >
          <a
            href={documentUrl}
            download={fileName}
            title="Descargar"
          >
            <IconDownload size={16} />
          </a>
        </Button>
        {onRemove && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onRemove}
            title="Eliminar documento"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <IconX size={16} />
          </Button>
        )}
      </div>
    </div>
  )
}

function DocumentViewerDialog({
  documentKey,
  open,
  onOpenChange,
}: {
  documentKey: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [loading, setLoading] = React.useState(true)
  const documentUrl = getDocumentUrl(documentKey)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl h-[90vh] max-h-[90vh] p-0 overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>Visor de documento</DialogTitle>
        </DialogHeader>
        <div className="relative flex h-full flex-col bg-muted/30">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10">
              <div className="flex flex-col items-center gap-3">
                <IconLoader2 size={32} className="animate-spin text-muted-foreground" />
                <span className="text-muted-foreground text-sm">Cargando documento...</span>
              </div>
            </div>
          )}
          <iframe
            src={documentUrl}
            className="h-full w-full flex-1"
            onLoad={() => setLoading(false)}
            title="Visor de PDF"
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function DocumentViewer({ documentKey, label, className }: DocumentViewerProps) {
  const [viewerOpen, setViewerOpen] = React.useState(false)

  if (!documentKey) {
    return (
      <p className="text-muted-foreground text-sm italic">
        Sin documento
      </p>
    )
  }

  return (
    <>
      <DocumentPreview
        documentKey={documentKey}
        label={label}
        onOpenViewer={() => setViewerOpen(true)}
        className={className}
      />
      <DocumentViewerDialog
        documentKey={documentKey}
        open={viewerOpen}
        onOpenChange={setViewerOpen}
      />
    </>
  )
}

export function DocumentViewerEditable({
  documentKey,
  label,
  onRemove,
  className,
}: DocumentViewerEditableProps) {
  const [viewerOpen, setViewerOpen] = React.useState(false)

  if (!documentKey) {
    return (
      <p className="text-muted-foreground text-sm italic">
        Sin documento
      </p>
    )
  }

  return (
    <>
      <DocumentPreview
        documentKey={documentKey}
        label={label}
        onOpenViewer={() => setViewerOpen(true)}
        onRemove={onRemove}
        className={className}
      />
      <DocumentViewerDialog
        documentKey={documentKey}
        open={viewerOpen}
        onOpenChange={setViewerOpen}
      />
    </>
  )
}
