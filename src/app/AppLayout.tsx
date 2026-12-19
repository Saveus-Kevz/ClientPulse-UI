import { Link, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../features/auth/useAuth'

const navLinkClass =
  'rounded-lg px-3 py-2 text-sm font-medium text-neutral-600 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2'

const primaryLinkClass =
  'rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2'

export function AppLayout() {
  const { status, user, logout } = useAuth()
  const navigate = useNavigate()

  function handleSignOut() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col bg-neutral-50 font-body text-neutral-800">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-lg text-lg font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <span
              aria-hidden="true"
              className="inline-flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white"
            >
              CP
            </span>
            <span className="font-heading">ClientPulse</span>
          </Link>

          <nav aria-label="Main navigation" className="flex items-center gap-2 sm:gap-3">
            {status === 'authenticated' && (
              <>
                <Link to="/" className={navLinkClass}>
                  Home
                </Link>
                <Link to="/customers" className={navLinkClass}>
                  Customers
                </Link>
                {user !== null && (
                  <span className="hidden text-sm text-neutral-500 sm:inline">{user.email}</span>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-neutral-700 hover:border-neutral-300 hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  Sign out
                </button>
              </>
            )}

            {status === 'unauthenticated' && (
              <>
                <Link to="/login" className={navLinkClass}>
                  Sign in
                </Link>
                <Link to="/register" className={primaryLinkClass}>
                  Create account
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}
