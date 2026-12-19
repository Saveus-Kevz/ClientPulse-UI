import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from './router'
import { AUTH_STORAGE_KEY } from '../features/auth/session-storage'
import type { AuthResponse } from '../lib/api/auth'
import { jsonResponse, stubFetch } from '../test/fetchStub'
import { renderRoutes } from '../test/renderWithProviders'

const user = { id: 'u-1', email: 'ada@example.com', role: 'USER' as const }

const authResponse: AuthResponse = {
  accessToken: 'jwt-token',
  tokenType: 'Bearer',
  expiresInSeconds: 3600,
  user,
}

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

describe('sign out', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('clears the client session, returns to login, and issues no request', async () => {
    seedSession()
    const fetchMock = stubFetch(() => jsonResponse(user))
    const { router } = renderRoutes(routes, { initialEntries: ['/'] })
    expect(
      await screen.findByRole('heading', { name: 'Welcome to ClientPulse' }),
    ).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(
      await screen.findByRole('heading', { name: 'Sign in to ClientPulse' }),
    ).toBeTruthy()
    expect(router.state.location.pathname).toBe('/login')
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('signing in after signing out stores the new session', async () => {
    const fetchMock = stubFetch((input) => {
      if (String(input) === '/api/auth/me') return jsonResponse(user)
      if (String(input) === '/api/auth/login') return jsonResponse(authResponse)
      throw new Error(`unexpected request: ${String(input)}`)
    })
    seedSession()
    renderRoutes(routes, { initialEntries: ['/'] })
    expect(
      await screen.findByRole('heading', { name: 'Welcome to ClientPulse' }),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(
      await screen.findByRole('heading', { name: 'Sign in to ClientPulse' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'ada@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'password1' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(
      await screen.findByRole('heading', { name: 'Welcome to ClientPulse' }),
    ).toBeTruthy()
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toContain('jwt-token')
    expect(fetchMock.mock.calls.map((call) => String(call[0]))).toEqual([
      '/api/auth/me',
      '/api/auth/login',
    ])
  })
})
