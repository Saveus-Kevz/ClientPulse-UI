import { Link } from 'react-router-dom'

export function NotFound() {
  return (
    <section className="mx-auto max-w-md rounded-xl border border-neutral-200 bg-white px-6 py-10 text-center shadow-sm">
      <p className="text-sm font-semibold uppercase tracking-wide text-primary">404</p>
      <h1 className="mt-2 font-heading text-2xl font-semibold text-neutral-900">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-neutral-600">
        The page you requested does not exist or may have moved.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      >
        Back to home
      </Link>
    </section>
  )
}
