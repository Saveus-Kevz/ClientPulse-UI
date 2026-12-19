import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../../app/router'
import type { AuthResponse } from '../../lib/api/auth'
import { jsonResponse, stubFetch } from '../../test/fetchStub'
import { renderRoutes } from '../../test/renderWithProviders'
import { AUTH_STORAGE_KEY } from './session-storage'

const user = { id: 'u-1', email: 'ada@example.com', role: 'USER' as const }

const authResponse: AuthResponse = {
  accessToken: 'jwt-token',
  tokenType: 'Bearer',
  expiresInSeconds: 3600,
  user,
}

function fillRegistration(email: string, password: string, confirmPassword: string) {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } })
  fireEvent.change(screen.getByLabelText('Confirm password'), {
    target: { value: confirmPassword },
  })
}

describe('RegisterPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('rejects a confirmation mismatch before contacting the backend', () => {
    const fetchMock = stubFetch(() => jsonResponse(authResponse, 201))
    renderRoutes(routes, { initialEntries: ['/register'] })
    fillRegistration('ada@example.com', 'password1', 'different1')

    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(screen.getByText('Passwords do not match.')).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('ends signed in on a successful registration and never sends the confirmation', async () => {
    const fetchMock = stubFetch(() => jsonResponse(authResponse, 201))
    const { router } = renderRoutes(routes, { initialEntries: ['/register'] })
    fillRegistration('ada@example.com', 'password1', 'password1')

    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(
      await screen.findByRole('heading', { name: 'Welcome to ClientPulse' }),
    ).toBeTruthy()
    expect(router.state.location.pathname).toBe('/')
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toContain('jwt-token')
    expect(screen.getByRole('banner').textContent).toContain('ada@example.com')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/register')
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({
      email: 'ada@example.com',
      password: 'password1',
    })
  })

  it('keeps the typed input and shows the reason when the backend rejects the registration', async () => {
    stubFetch(() =>
      jsonResponse(
        {
          title: 'Email Already Registered',
          status: 409,
          detail: 'Email is already registered: ada@example.com',
        },
        409,
      ),
    )
    renderRoutes(routes, { initialEntries: ['/register'] })
    fillRegistration('ada@example.com', 'password1', 'password1')

    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Email is already registered: ada@example.com',
    )
    expect(screen.getByRole('heading', { name: 'Create your ClientPulse account' })).toBeTruthy()
    expect((screen.getByLabelText('Email') as HTMLInputElement).value).toBe('ada@example.com')
    expect((screen.getByLabelText('Password') as HTMLInputElement).value).toBe('password1')
    expect((screen.getByLabelText('Confirm password') as HTMLInputElement).value).toBe(
      'password1',
    )
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()
  })
})
