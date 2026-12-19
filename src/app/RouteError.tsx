import { Link, isRouteErrorResponse, useRouteError } from 'react-router-dom'

export function RouteError() {
  const error = useRouteError()

  let detail = 'An unexpected error occurred. Please try again.'
  if (isRouteErrorResponse(error)) {
    detail = error.statusText || `Request failed with status ${error.status}.`
  } else if (error instanceof Error && error.message !== '') {
    detail = error.message
  }

  return (
    <section
      role="alert"
      className="mx-auto max-w-md rounded-xl border border-error/30 bg-white px-6 py-10 text-center shadow-sm"
    >
      <h1 className="font-heading text-2xl font-semibold text-neutral-900">
        Something went wrong
      </h1>
      <p className="mt-2 text-sm text-neutral-600">{detail}</p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      >
        Back to home
      </Link>
    </section>
  )
}
