import { secondaryButtonClass } from './customer-ui'

export interface PaginationProps {
  /** 1-based current page. */
  page: number
  totalPages: number
  totalElements: number
  onPageChange: (page: number) => void
}

export function Pagination({ page, totalPages, totalElements, onPageChange }: PaginationProps) {
  const displayTotalPages = Math.max(totalPages, 1)
  const hasPrevious = page > 1
  const hasNext = page < totalPages

  return (
    <nav
      aria-label="Customer pagination"
      className="flex flex-col gap-3 border-t border-neutral-200 px-4 py-3 text-sm text-neutral-600 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-center gap-4">
        <p>
          {totalElements} {totalElements === 1 ? 'customer' : 'customers'} total
        </p>
        <p>
          Page {page} of {displayTotalPages}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className={secondaryButtonClass}
          disabled={!hasPrevious}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className={secondaryButtonClass}
          disabled={!hasNext}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </nav>
  )
}
