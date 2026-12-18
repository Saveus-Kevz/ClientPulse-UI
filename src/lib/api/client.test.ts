import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyResponse, jsonResponse, stubFetch } from '../../test/fetchStub'
import { apiRequest, configureApiClient } from './client'
import { ApiError } from './errors'

describe('apiRequest', () => {
  beforeEach(() => {
    configureApiClient({ getToken: () => null, onUnauthorized: null })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('prefixes relative paths with /api and sends JSON bodies', async () => {
    const mock = stubFetch(() => jsonResponse({ id: 'u1' }))

    const result = await apiRequest<{ id: string }>('/auth/login', {
      method: 'POST',
      body: { email: 'ada@example.com', password: 'password1' },
    })

    expect(mock).toHaveBeenCalledTimes(1)
    const [url, init] = mock.mock.calls[0]
    expect(url).toBe('/api/auth/login')
    expect(init?.method).toBe('POST')
    expect(new Headers(init?.headers).get('Content-Type')).toBe('application/json')
    expect(init?.body).toBe(
      JSON.stringify({ email: 'ada@example.com', password: 'password1' }),
    )
    expect(result).toEqual({ id: 'u1' })
  })

  it('adds the Authorization header only when a token is set', async () => {
    let token: string | null = 'tok-123'
    configureApiClient({ getToken: () => token })
    const mock = stubFetch(() => jsonResponse({ ok: true }))

    await apiRequest('/auth/me')
    expect(new Headers(mock.mock.calls[0][1]?.headers).get('Authorization')).toBe(
      'Bearer tok-123',
    )

    token = null
    await apiRequest('/auth/me')
    expect(new Headers(mock.mock.calls[1][1]?.headers).get('Authorization')).toBeNull()
  })

  it('invokes onUnauthorized exactly once per 401 and rejects with ApiError', async () => {
    const onUnauthorized = vi.fn()
    configureApiClient({ onUnauthorized })
    stubFetch(() =>
      jsonResponse(
        { title: 'Unauthorized', status: 401, detail: 'Authentication required' },
        401,
      ),
    )

    await expect(apiRequest('/auth/me')).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
      message: 'Authentication required',
    })
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
  })

  it('does not invoke onUnauthorized for non-401 errors', async () => {
    const onUnauthorized = vi.fn()
    configureApiClient({ onUnauthorized })
    stubFetch(() =>
      jsonResponse({ title: 'Email Already Registered', detail: 'Email already in use' }, 409),
    )

    await expect(apiRequest('/auth/register', { method: 'POST', body: {} })).rejects.toMatchObject({
      status: 409,
      message: 'Email already in use',
    })
    expect(onUnauthorized).not.toHaveBeenCalled()
  })

  it('converts transport failures into an ApiError without a status', async () => {
    stubFetch(() => {
      throw new TypeError('Failed to fetch')
    })

    const error = await apiRequest('/auth/me').catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBeUndefined()
    expect((error as ApiError).code).toBe('network_error')
  })

  it('returns undefined for an empty 204 response', async () => {
    stubFetch(() => emptyResponse(204))

    await expect(apiRequest('/customers')).resolves.toBeUndefined()
  })
})
