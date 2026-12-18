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
        <h2 className="font-heading text-lg font-semibold text-neutral-900">
          Customer management is next
        </h2>
        <p className="mt-2 text-sm text-neutral-600">
          The application shell and authentication are in place. Customer views will arrive in a
          follow-up change.
        </p>
      </div>
    </section>
  )
}
