import * as React from "react"
import { Button } from "@/components/ui/button"
import { IconChevronLeft, IconChevronRight, IconChevronsLeft, IconChevronsRight } from "@tabler/icons-react"

export type PaginationProps = {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  siblingsCount?: number
}

function usePagination(currentPage: number, totalPages: number, siblingsCount: number = 1): (number | "dots")[] {
  return React.useMemo(() => {
    const totalPageNumbers = siblingsCount + 5

    if (totalPageNumbers >= totalPages) {
      return Array.from({ length: totalPages }, (_, i) => i + 1)
    }

    const leftSiblingIndex = Math.max(currentPage - siblingsCount, 1)
    const rightSiblingIndex = Math.min(currentPage + siblingsCount, totalPages)

    const shouldShowLeftDots = leftSiblingIndex > 2
    const shouldShowRightDots = rightSiblingIndex < totalPages - 2

    const firstPageIndex = 1
    const lastPageIndex = totalPages

    if (!shouldShowLeftDots && shouldShowRightDots) {
      const leftItemCount = 3 + 2 * siblingsCount
      const leftRange = Array.from({ length: leftItemCount }, (_, i) => i + 1)

      return [...leftRange, "dots", totalPages]
    }

    if (shouldShowLeftDots && !shouldShowRightDots) {
      const rightItemCount = 3 + 2 * siblingsCount
      const rightRange = Array.from(
        { length: rightItemCount },
        (_, i) => totalPages - rightItemCount + i + 1
      )

      return [firstPageIndex, "dots", ...rightRange]
    }

    if (shouldShowLeftDots && shouldShowRightDots) {
      const middleRange = Array.from(
        { length: rightSiblingIndex - leftSiblingIndex + 1 },
        (_, i) => leftSiblingIndex + i
      )

      return [firstPageIndex, "dots", ...middleRange, "dots", lastPageIndex]
    }

    return []
  }, [currentPage, totalPages, siblingsCount])
}

export function Pagination({ currentPage, totalPages, onPageChange, siblingsCount = 1 }: PaginationProps) {
  const paginationRange = usePagination(currentPage, totalPages, siblingsCount)

  if (currentPage === 0 || totalPages < 2) {
    return null
  }

  const onNext = () => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1)
    }
  }

  const onPrevious = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1)
    }
  }

  const onFirst = () => {
    onPageChange(1)
  }

  const onLast = () => {
    onPageChange(totalPages)
  }

  return (
    <nav className="flex items-center justify-center gap-1" aria-label="Paginacion">
      <Button
        variant="outline"
        size="icon"
        onClick={onFirst}
        disabled={currentPage === 1}
        aria-label="Primera pagina"
      >
        <IconChevronsLeft size={16} />
      </Button>
      <Button
        variant="outline"
        size="icon"
        onClick={onPrevious}
        disabled={currentPage === 1}
        aria-label="Pagina anterior"
      >
        <IconChevronLeft size={16} />
      </Button>

      <div className="flex items-center gap-1">
        {paginationRange.map((pageNumber, index) => {
          if (pageNumber === "dots") {
            return (
              <span key={`dots-${index}`} className="px-2 text-muted-foreground">
                ...
              </span>
            )
          }

          return (
            <Button
              key={pageNumber}
              variant={pageNumber === currentPage ? "default" : "outline"}
              size="icon"
              onClick={() => onPageChange(pageNumber)}
              aria-label={`Pagina ${pageNumber}`}
              aria-current={pageNumber === currentPage ? "page" : undefined}
            >
              {pageNumber}
            </Button>
          )
        })}
      </div>

      <Button
        variant="outline"
        size="icon"
        onClick={onNext}
        disabled={currentPage === totalPages}
        aria-label="Pagina siguiente"
      >
        <IconChevronRight size={16} />
      </Button>
      <Button
        variant="outline"
        size="icon"
        onClick={onLast}
        disabled={currentPage === totalPages}
        aria-label="Ultima pagina"
      >
        <IconChevronsRight size={16} />
      </Button>
    </nav>
  )
}
