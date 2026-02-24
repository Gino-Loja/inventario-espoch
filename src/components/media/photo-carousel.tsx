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
  IconChevronLeft,
  IconChevronRight,
  IconZoomIn,
  IconZoomOut,
  IconDownload,
  IconX,
} from "@tabler/icons-react"

type PhotoCarouselProps = {
  photos: string[]
  className?: string
}

type PhotoCarouselPreviewProps = {
  photos: string[]
  onOpenLightbox: (index: number) => void
  onRemove?: (index: number) => void
  className?: string
}

type LightboxProps = {
  photos: string[]
  initialIndex: number
  open: boolean
  onOpenChange: (open: boolean) => void
}

function normalizePhotoUrl(url: string): string {
  if (url.startsWith("/api/files/")) {
    return url
  }
  const urlObj = new URL(url, "http://localhost")
  if (urlObj.pathname.startsWith("/items/") || urlObj.pathname.startsWith("/documents/") || urlObj.pathname.startsWith("/assets/")) {
    return `/api/files${urlObj.pathname}`
  }
  return url
}

function PhotoCarouselPreview({ photos, onOpenLightbox, onRemove, className }: PhotoCarouselPreviewProps) {
  if (photos.length === 0) return null

  return (
    <div className={cn("flex flex-wrap gap-3", className)}>
      {photos.map((photo, index) => {
        const normalizedUrl = normalizePhotoUrl(photo)
        return (
          <div
            key={`${photo}-${index}`}
            className="group relative"
          >
            <button
              type="button"
              onClick={() => onOpenLightbox(index)}
              className="focus:ring-ring relative h-20 w-20 overflow-hidden rounded-lg border ring-offset-background transition-all hover:ring-2 focus:outline-none focus:ring-2"
            >
              <img
                src={normalizedUrl}
                alt={`Foto ${index + 1}`}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/20">
                <IconZoomIn className="size-5 text-white opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
            </button>
            {onRemove && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onRemove(index)
                }}
                className="bg-destructive text-destructive-foreground absolute -right-1.5 -top-1.5 rounded-full p-0.5 opacity-0 transition-opacity group-hover:opacity-100"
              >
                <IconX size={12} />
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}

function Lightbox({ photos, initialIndex, open, onOpenChange }: LightboxProps) {
  const [currentIndex, setCurrentIndex] = React.useState(initialIndex)
  const [zoom, setZoom] = React.useState(1)

  const normalizedPhotos = React.useMemo(() => 
    photos.map(normalizePhotoUrl), 
    [photos]
  )

  React.useEffect(() => {
    if (open) {
      setCurrentIndex(initialIndex)
      setZoom(1)
    }
  }, [open, initialIndex])

  const handlePrevious = React.useCallback(() => {
    setCurrentIndex((prev) => (prev === 0 ? normalizedPhotos.length - 1 : prev - 1))
    setZoom(1)
  }, [normalizedPhotos.length])

  const handleNext = React.useCallback(() => {
    setCurrentIndex((prev) => (prev === normalizedPhotos.length - 1 ? 0 : prev + 1))
    setZoom(1)
  }, [normalizedPhotos.length])

  const handleZoomIn = React.useCallback(() => {
    setZoom((prev) => Math.min(prev + 0.5, 3))
  }, [])

  const handleZoomOut = React.useCallback(() => {
    setZoom((prev) => Math.max(prev - 0.5, 0.5))
  }, [])

  const handleKeyDown = React.useCallback(
    (e: KeyboardEvent) => {
      if (!open) return
      if (e.key === "ArrowLeft") handlePrevious()
      if (e.key === "ArrowRight") handleNext()
      if (e.key === "+" || e.key === "=") handleZoomIn()
      if (e.key === "-") handleZoomOut()
    },
    [open, handlePrevious, handleNext, handleZoomIn, handleZoomOut]
  )

  React.useEffect(() => {
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [handleKeyDown])

  if (normalizedPhotos.length === 0) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl h-[90vh] max-h-[90vh] p-0 overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>Visor de fotos</DialogTitle>
        </DialogHeader>
        <div className="relative flex h-full flex-col bg-black">
          <div className="absolute left-4 top-4 z-10 flex items-center gap-2">
            <span className="text-white text-sm">
              {currentIndex + 1} / {normalizedPhotos.length}
            </span>
          </div>
          
          <div className="absolute right-12 top-4 z-10 flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={handleZoomOut}
              className="text-white hover:bg-white/20"
            >
              <IconZoomOut size={18} />
            </Button>
            <span className="text-white text-xs min-w-[3rem] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={handleZoomIn}
              className="text-white hover:bg-white/20"
            >
              <IconZoomIn size={18} />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              asChild
              className="text-white hover:bg-white/20"
            >
              <a
                href={normalizedPhotos[currentIndex]}
                download
                target="_blank"
                rel="noopener noreferrer"
              >
                <IconDownload size={18} />
              </a>
            </Button>
          </div>

          <div className="flex flex-1 items-center justify-center overflow-hidden p-4">
            <img
              src={normalizedPhotos[currentIndex]}
              alt={`Foto ${currentIndex + 1}`}
              className="max-h-full max-w-full object-contain transition-transform duration-200"
              style={{ transform: `scale(${zoom})` }}
            />
          </div>

          {normalizedPhotos.length > 1 && (
            <>
              <Button
                variant="ghost"
                size="icon"
                onClick={handlePrevious}
                className="absolute left-2 top-1/2 -translate-y-1/2 text-white hover:bg-white/20"
              >
                <IconChevronLeft size={24} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleNext}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-white hover:bg-white/20"
              >
                <IconChevronRight size={24} />
              </Button>
            </>
          )}

          {normalizedPhotos.length > 1 && (
            <div className="flex justify-center gap-2 p-4">
              {normalizedPhotos.map((photo, index) => (
                <button
                  key={`thumb-${index}`}
                  type="button"
                  onClick={() => {
                    setCurrentIndex(index)
                    setZoom(1)
                  }}
                  className={cn(
                    "h-12 w-12 overflow-hidden rounded-md border-2 transition-all",
                    index === currentIndex
                      ? "border-white ring-2 ring-white/50"
                      : "border-transparent opacity-60 hover:opacity-100"
                  )}
                >
                  <img
                    src={photo}
                    alt={`Miniatura ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function PhotoCarousel({ photos, className }: PhotoCarouselProps) {
  const [lightboxOpen, setLightboxOpen] = React.useState(false)
  const [lightboxIndex, setLightboxIndex] = React.useState(0)

  const handleOpenLightbox = (index: number) => {
    setLightboxIndex(index)
    setLightboxOpen(true)
  }

  if (photos.length === 0) {
    return (
      <p className="text-muted-foreground text-sm italic">
        Sin fotos
      </p>
    )
  }

  return (
    <>
      <PhotoCarouselPreview
        photos={photos}
        onOpenLightbox={handleOpenLightbox}
        className={className}
      />
      <Lightbox
        photos={photos}
        initialIndex={lightboxIndex}
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
      />
    </>
  )
}

export function PhotoCarouselEditable({
  photos,
  onRemove,
  className,
}: PhotoCarouselProps & { onRemove: (index: number) => void }) {
  const [lightboxOpen, setLightboxOpen] = React.useState(false)
  const [lightboxIndex, setLightboxIndex] = React.useState(0)

  const handleOpenLightbox = (index: number) => {
    setLightboxIndex(index)
    setLightboxOpen(true)
  }

  if (photos.length === 0) {
    return (
      <p className="text-muted-foreground text-sm italic">
        Sin fotos
      </p>
    )
  }

  return (
    <>
      <PhotoCarouselPreview
        photos={photos}
        onOpenLightbox={handleOpenLightbox}
        onRemove={onRemove}
        className={className}
      />
      <Lightbox
        photos={photos}
        initialIndex={lightboxIndex}
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
      />
    </>
  )
}
