import { primaryButtonClass } from './customer-ui'

export function CustomerListLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center gap-3 px-4 py-10 text-sm text-neutral-500"
    >
      <div aria-hidden="true" className="w-full max-w-md space-y-2">
        <div className="h-3 animate-pulse rounded bg-neutral-100" />
        <div className="h-3 animate-pulse rounded bg-neutral-100" />
        <div className="h-3 animate-pulse rounded bg-neutral-100" />
      </div>
      <p>Loading customers…</p>
    </div>
  )
}

export function CustomerListEmpty() {
  return (
    <div className="px-4 py-10 text-center">
      <p className="text-sm font-medium text-neutral-700">No customers match this view.</p>
      <p className="mt-1 text-sm text-neutral-500">
        Try adjusting your search or status filter.
      </p>
    </div>
  )
}

export function CustomerListError({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <div
      role="alert"
      className="mx-4 my-6 flex flex-col gap-3 rounded-lg border border-error/30 bg-error/10 px-4 py-3 text-sm text-error sm:flex-row sm:items-center sm:justify-between"
    >
      <p>{message}</p>
      <button type="button" onClick={onRetry} className={primaryButtonClass}>
        Retry
      </button>
    </div>
  )
}
