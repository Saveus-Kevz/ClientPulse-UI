import { Link } from 'react-router-dom'
import { cardClass, linkClass, primaryButtonClass } from './customer-ui'

export function CustomerDetailLoading() {
  return (
    <div role="status" aria-live="polite" className="py-10 text-center text-sm text-neutral-500">
      Loading customer…
    </div>
  )
}

export function CustomerDetailError({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-lg border border-error/30 bg-error/10 px-4 py-3 text-sm text-error sm:flex-row sm:items-center sm:justify-between"
    >
      <p>{message}</p>
      <button type="button" onClick={onRetry} className={primaryButtonClass}>
        Retry
      </button>
    </div>
  )
}

export function CustomerNotFound() {
  return (
    <section className={`${cardClass} mx-auto max-w-lg p-8 text-center`}>
      <h1 className="font-heading text-2xl font-semibold text-neutral-900">Customer not found</h1>
      <p className="mt-2 text-sm text-neutral-600">
        We couldn&apos;t find a customer with that ID.
      </p>
      <Link to="/customers" className={`mt-6 inline-block ${linkClass}`}>
        Back to customers
      </Link>
    </section>
  )
}
