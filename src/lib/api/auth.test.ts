import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, stubFetch } from '../../test/fetchStub'
import { getCurrentUser, login, register, type AuthResponse, type UserResponse } from './auth'
import { configureApiClient } from './client'

const user: UserResponse = {
  id: '5a0f0d5e-4b5c-4d7c-9f0a-1a2b3c4d5e6f',
  email: 'ada@example.com',
  role: 'USER',
}

const authResponse: AuthResponse = {
  accessToken: 'jwt-token',
  tokenType: 'Bearer',
  expiresInSeconds: 3600,
  user,
}

describe('auth API', () => {
  beforeEach(() => {
    configureApiClient({ getToken: () => null, onUnauthorized: null })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('login posts credentials to /api/auth/login and returns typed auth data', async () => {
    const mock = stubFetch(() => jsonResponse(authResponse))

    const result = await login({ email: 'ada@example.com', password: 'password1' })

    expect(mock.mock.calls[0][0]).toBe('/api/auth/login')
    expect(mock.mock.calls[0][1]?.method).toBe('POST')
    expect(result.accessToken).toBe('jwt-token')
    expect(result.user).toEqual(user)
  })

  it('register posts only email and password to /api/auth/register', async () => {
    const mock = stubFetch(() => jsonResponse(authResponse, 201))

    const result = await register({ email: 'ada@example.com', password: 'password1' })

    expect(mock.mock.calls[0][0]).toBe('/api/auth/register')
    expect(JSON.parse(String(mock.mock.calls[0][1]?.body))).toEqual({
      email: 'ada@example.com',
      password: 'password1',
    })
    expect(result.user.role).toBe('USER')
  })

  it('getCurrentUser GETs /api/auth/me with the bearer token and returns the user', async () => {
    configureApiClient({ getToken: () => 'jwt-token' })
    const mock = stubFetch(() => jsonResponse(user))

    const result = await getCurrentUser()

    expect(mock.mock.calls[0][0]).toBe('/api/auth/me')
    expect(new Headers(mock.mock.calls[0][1]?.headers).get('Authorization')).toBe(
      'Bearer jwt-token',
    )
    expect(result).toEqual(user)
  })
})
