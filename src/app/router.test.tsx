import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RouteObject } from 'react-router-dom'
import { AUTH_STORAGE_KEY } from '../features/auth/session-storage'
import { jsonResponse, stubFetch } from '../test/fetchStub'
import { renderRoutes } from '../test/renderWithProviders'
import { AppLayout } from './AppLayout'
import { RouteError } from './RouteError'
import { routes } from './router'

const user = { id: 'u-1', email: 'ada@example.com', role: 'USER' as const }

function seedSession() {
  localStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({
      token: 'stored-token',
      expiresAt: Date.now() + 60_000,
      user,
    }),
  )
}

describe('router', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('renders a declared public route', () => {
    renderRoutes(routes, { initialEntries: ['/login'] })

    expect(screen.getByRole('heading', { name: 'Sign in to ClientPulse' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Customers' })).toBeNull()
  })

  it('renders the not-found screen with a link back to the home route for an unmatched path', () => {
    renderRoutes(routes, { initialEntries: ['/no-such-page'] })

    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeTruthy()
    const homeLink = screen.getByRole('link', { name: 'Back to home' })
    expect(homeLink.getAttribute('href')).toBe('/')
  })

  it('redirects unauthenticated visitors from a protected route to login', async () => {
    const { router } = renderRoutes(routes, { initialEntries: ['/'] })

    expect(
      await screen.findByRole('heading', { name: 'Sign in to ClientPulse' }),
    ).toBeTruthy()
    expect(router.state.location.pathname).toBe('/login')
    expect(router.state.location.state).toMatchObject({ from: { pathname: '/' } })
  })

  it('lets an authenticated visitor reach the protected home route', async () => {
    seedSession()
    stubFetch(() => jsonResponse(user))
    renderRoutes(routes, { initialEntries: ['/'] })

    expect(
      await screen.findByRole('heading', { name: 'Welcome to ClientPulse' }),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Customers' }).getAttribute('href')).toBe(
      '/customers',
    )
    expect(screen.getByRole('link', { name: 'View customers' }).getAttribute('href')).toBe(
      '/customers',
    )
  })

  it('returns an unauthenticated visitor to the requested customers path after sign-in', async () => {
    const authResponse = {
      accessToken: 'jwt-token',
      tokenType: 'Bearer',
      expiresInSeconds: 3600,
      user,
    }
    const fetchMock = stubFetch((input) => {
      const url = String(input)
      if (url === '/api/auth/login') return jsonResponse(authResponse)
      if (url.startsWith('/api/customers')) {
        return jsonResponse({
          content: [],
          page: 0,
          size: 15,
          totalElements: 0,
          totalPages: 0,
        })
      }
      throw new Error(`unexpected request: ${url}`)
    })
    const { router } = renderRoutes(routes, {
      initialEntries: ['/customers?q=ada&status=ACTIVE'],
    })

    expect(
      await screen.findByRole('heading', { name: 'Sign in to ClientPulse' }),
    ).toBeTruthy()
    expect(router.state.location.pathname).toBe('/login')

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'ada@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'password1' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('heading', { name: 'Customers' })).toBeTruthy()
    expect(router.state.location.pathname).toBe('/customers')
    expect(router.state.location.search).toBe('?q=ada&status=ACTIVE')
    await waitFor(() => {
      expect(fetchMock.mock.calls.map((call) => String(call[0]))).toContain(
        '/api/customers?q=ada&status=ACTIVE&page=0&size=15',
      )
    })
  })

  it('redirects an unauthenticated visitor from a nested customer route to login', async () => {
    const { router } = renderRoutes(routes, { initialEntries: ['/customers/new'] })

    expect(
      await screen.findByRole('heading', { name: 'Sign in to ClientPulse' }),
    ).toBeTruthy()
    expect(router.state.location.pathname).toBe('/login')
    expect(router.state.location.state).toMatchObject({
      from: { pathname: '/customers/new' },
    })
  })

  it('contains a screen render error in the content region and keeps the header usable', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    function Bomb(): never {
      throw new Error('boom')
    }
    const boomRoutes: RouteObject[] = [
      {
        element: <AppLayout />,
        children: [
          {
            errorElement: <RouteError />,
            children: [{ path: 'boom', element: <Bomb /> }],
          },
        ],
      },
    ]
    renderRoutes(boomRoutes, { initialEntries: ['/boom'] })

    expect(await screen.findByRole('heading', { name: 'Something went wrong' })).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toContain('boom')
    expect(screen.getByRole('banner')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'ClientPulse' })).toBeTruthy()
  })

  it('keeps the header mounted while the routed content changes', async () => {
    const { router } = renderRoutes(routes, { initialEntries: ['/login'] })
    const header = screen.getByRole('banner')
    expect(header).toBeTruthy()

    fireEvent.click(screen.getByRole('link', { name: 'Create an account' }))

    expect(
      await screen.findByRole('heading', { name: 'Create your ClientPulse account' }),
    ).toBeTruthy()
    expect(screen.getByRole('banner')).toBe(header)
    expect(router.state.location.pathname).toBe('/register')
  })

  it('reflects session state in the header navigation', async () => {
    seedSession()
    stubFetch(() => jsonResponse(user))
    const { router } = renderRoutes(routes, { initialEntries: ['/'] })

    expect(await screen.findByText('ada@example.com')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull()

    await act(async () => {
      await router.navigate('/login')
    })

    expect(screen.getByRole('banner').textContent).toContain('ada@example.com')
    expect(screen.queryByRole('link', { name: 'Create account' })).toBeNull()
  })
})
