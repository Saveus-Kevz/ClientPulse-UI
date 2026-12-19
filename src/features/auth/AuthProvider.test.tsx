import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthResponse } from '../../lib/api/auth'
import { apiRequest, configureApiClient } from '../../lib/api/client'
import { jsonResponse, stubFetch } from '../../test/fetchStub'
import { renderWithProviders } from '../../test/renderWithProviders'
import { useAuth } from './useAuth'
import { AUTH_STORAGE_KEY, type StoredSession } from './session-storage'

const user = { id: 'u-1', email: 'ada@example.com', role: 'USER' as const }

const authResponse: AuthResponse = {
  accessToken: 'jwt-token',
  tokenType: 'Bearer',
  expiresInSeconds: 3600,
  user,
}

function seedSession(overrides: Partial<StoredSession> = {}): StoredSession {
  const session: StoredSession = {
    token: 'stored-token',
    expiresAt: Date.now() + 60_000,
    user,
    ...overrides,
  }
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
  return session
}

function readStorage(): StoredSession | null {
  const raw = localStorage.getItem(AUTH_STORAGE_KEY)
  return raw === null ? null : (JSON.parse(raw) as StoredSession)
}

function AuthProbe() {
  const auth = useAuth()
  return (
    <div>
      <p data-testid="status">{auth.status}</p>
      <p data-testid="user">{auth.user?.email ?? 'none'}</p>
      <p data-testid="token">{auth.token ?? 'none'}</p>
      <button
        type="button"
        onClick={() => {
          void auth.login({ email: 'ada@example.com', password: 'password1' }).catch(() => undefined)
        }}
      >
        login
      </button>
      <button type="button" onClick={() => auth.logout()}>
        logout
      </button>
      <button type="button" onClick={() => auth.sessionExpired()}>
        expire
      </button>
      <button
        type="button"
        onClick={() => {
          void apiRequest('/customers').catch(() => undefined)
        }}
      >
        call api
      </button>
    </div>
  )
}

function renderProbe() {
  return renderWithProviders(<AuthProbe />)
}

describe('AuthProvider', () => {
  beforeEach(() => {
    localStorage.clear()
    configureApiClient({ getToken: () => null, onUnauthorized: null })
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('login stores the session and marks the user authenticated', async () => {
    const fetchMock = stubFetch(() => jsonResponse(authResponse))
    renderProbe()
    expect(screen.getByTestId('status').textContent).toBe('unauthenticated')

    fireEvent.click(screen.getByRole('button', { name: 'login' }))

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('authenticated')
    })
    expect(screen.getByTestId('user').textContent).toBe('ada@example.com')
    expect(screen.getByTestId('token').textContent).toBe('jwt-token')
    const stored = readStorage()
    expect(stored?.token).toBe('jwt-token')
    expect(stored?.user).toEqual(user)
    expect(stored?.expiresAt).toBeGreaterThan(Date.now())
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/login')
  })

  it('logout clears storage and state without contacting the backend', async () => {
    const fetchMock = stubFetch((input) => {
      if (String(input) === '/api/auth/login') return jsonResponse(authResponse)
      throw new Error(`unexpected request: ${String(input)}`)
    })
    renderProbe()
    fireEvent.click(screen.getByRole('button', { name: 'login' }))
    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('authenticated')
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'logout' }))

    expect(screen.getByTestId('status').textContent).toBe('unauthenticated')
    expect(screen.getByTestId('user').textContent).toBe('none')
    expect(screen.getByTestId('token').textContent).toBe('none')
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('sessionExpired clears the stored session and state', async () => {
    seedSession()
    stubFetch(() => jsonResponse(user))
    renderProbe()
    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('authenticated')
    })
    expect(readStorage()?.token).toBe('stored-token')

    fireEvent.click(screen.getByRole('button', { name: 'expire' }))

    expect(screen.getByTestId('status').textContent).toBe('unauthenticated')
    expect(screen.getByTestId('user').textContent).toBe('none')
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()
  })

  it('confirms a valid stored token with GET /api/auth/me before activating the session', async () => {
    seedSession()
    const fetchMock = stubFetch(() => jsonResponse({ ...user, email: 'fresh@example.com' }))
    renderProbe()
    expect(screen.getByTestId('status').textContent).toBe('loading')

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('authenticated')
    })
    expect(screen.getByTestId('user').textContent).toBe('fresh@example.com')
    expect(readStorage()?.token).toBe('stored-token')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/me')
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get('Authorization')).toBe(
      'Bearer stored-token',
    )
  })

  it('falls through to unauthenticated when the stored token is rejected with 401', async () => {
    seedSession()
    const fetchMock = stubFetch(() =>
      jsonResponse({ title: 'Unauthorized', detail: 'Authentication required' }, 401),
    )
    renderProbe()

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('unauthenticated')
    })
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('starts unauthenticated without a request when no session is stored', async () => {
    const fetchMock = stubFetch(() => jsonResponse({}))
    renderProbe()

    expect(screen.getByTestId('status').textContent).toBe('unauthenticated')
    await waitFor(() => {
      expect(fetchMock).not.toHaveBeenCalled()
    })
  })

  it('wires a 401 from an arbitrary request to sessionExpired and clears the session', async () => {
    const fetchMock = stubFetch((input) => {
      if (String(input) === '/api/auth/login') return jsonResponse(authResponse)
      return jsonResponse({ title: 'Unauthorized', detail: 'Authentication required' }, 401)
    })
    renderProbe()
    fireEvent.click(screen.getByRole('button', { name: 'login' }))
    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('authenticated')
    })
    expect(readStorage()?.token).toBe('jwt-token')

    fireEvent.click(screen.getByRole('button', { name: 'call api' }))

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('unauthenticated')
    })
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()
    expect(screen.getByTestId('token').textContent).toBe('none')
    const lastCall = fetchMock.mock.calls.at(-1)
    expect(lastCall?.[0]).toBe('/api/customers')
    expect(new Headers(lastCall?.[1]?.headers).get('Authorization')).toBe('Bearer jwt-token')
  })

  it('discards an expired stored session on startup without contacting the backend', async () => {
    seedSession({ expiresAt: Date.now() - 1_000 })
    const fetchMock = stubFetch(() => jsonResponse({}))
    renderProbe()

    expect(screen.getByTestId('status').textContent).toBe('unauthenticated')
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()
    await waitFor(() => {
      expect(fetchMock).not.toHaveBeenCalled()
    })
  })
})
