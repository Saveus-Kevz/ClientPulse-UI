import { Link } from 'react-router-dom'
import { primaryButtonClass } from '../features/customers/customer-ui'
import { useAuth } from '../features/auth/useAuth'

export function HomePage() {
  const { user } = useAuth()

  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-medium text-primary">Overview</p>
        <h1 className="mt-1 font-heading text-2xl font-semibold text-neutral-900 sm:text-3xl">
          Welcome to ClientPulse
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          You are signed in{user !== null ? ` as ${user.email}` : ''}.
        </p>
      </div>

      <div className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm">
        <h2 className="font-heading text-lg font-semibold text-neutral-900">Customers</h2>
        <p className="mt-2 text-sm text-neutral-600">
          Search your customer book, review details, and keep records up to date.
        </p>
        <Link to="/customers" className={`mt-4 inline-block ${primaryButtonClass}`}>
          View customers
        </Link>
      </div>
    </section>
  )
}
