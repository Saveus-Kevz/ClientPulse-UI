import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthResponse } from '../../lib/api/auth'
import { jsonResponse, stubFetch } from '../../test/fetchStub'
import { renderRoutes } from '../../test/renderWithProviders'
import { routes } from '../../app/router'
import { AUTH_STORAGE_KEY } from './session-storage'

const user = { id: 'u-1', email: 'ada@example.com', role: 'USER' as const }

const authResponse: AuthResponse = {
  accessToken: 'jwt-token',
  tokenType: 'Bearer',
  expiresInSeconds: 3600,
  user,
}

function fillLogin(email: string, password: string) {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } })
}

describe('LoginPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('shows inline validation errors and blocks submission for invalid input', () => {
    const fetchMock = stubFetch(() => jsonResponse(authResponse))
    renderRoutes(routes, { initialEntries: ['/login'] })

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(screen.getByText('Email is required.')).toBeTruthy()
    expect(screen.getByText('Password is required.')).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()

    fillLogin('not-an-email', 'short')
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(screen.getByText('Enter a valid email address.')).toBeTruthy()
    expect(screen.getByText('Password must be at least 8 characters.')).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('shows the authentication error for rejected credentials and establishes no session', async () => {
    const fetchMock = stubFetch(() =>
      jsonResponse({ title: 'Unauthorized', status: 401, detail: 'Invalid email or password' }, 401),
    )
    renderRoutes(routes, { initialEntries: ['/login'] })
    fillLogin('ada@example.com', 'wrong-password')

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect((await screen.findByRole('alert')).textContent).toBe('Invalid email or password')
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()
    expect(screen.getByRole('heading', { name: 'Sign in to ClientPulse' })).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('redirects to the originally requested protected route on success', async () => {
    const fetchMock = stubFetch(() => jsonResponse(authResponse))
    const { router } = renderRoutes(routes, { initialEntries: ['/'] })
    expect(
      await screen.findByRole('heading', { name: 'Sign in to ClientPulse' }),
    ).toBeTruthy()
    expect(router.state.location.pathname).toBe('/login')

    fillLogin('ada@example.com', 'password1')
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(
      await screen.findByRole('heading', { name: 'Welcome to ClientPulse' }),
    ).toBeTruthy()
    expect(router.state.location.pathname).toBe('/')
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toContain('jwt-token')
    expect(screen.getByRole('banner').textContent).toContain('ada@example.com')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/login')
  })

  it('recovers from a transport failure with a readable error', async () => {
    stubFetch(() => {
      throw new TypeError('Failed to fetch')
    })
    renderRoutes(routes, { initialEntries: ['/login'] })
    fillLogin('ada@example.com', 'password1')

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toMatch(/unable to reach the server/i)
    })
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()
  })
})
