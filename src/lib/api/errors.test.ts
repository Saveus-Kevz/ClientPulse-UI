import { describe, expect, it } from 'vitest'
import { ApiError, mapErrorBody, transportError } from './errors'

describe('mapErrorBody', () => {
  it('maps a known RFC 9457 ProblemDetail body including validation details', () => {
    const error = mapErrorBody(400, {
      type: 'about:blank',
      title: 'Validation Failed',
      status: 400,
      detail: 'Validation failed',
      errors: { email: 'must be a well-formed email address' },
    })

    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(400)
    expect(error.message).toBe('Validation failed')
    expect(error.details).toEqual({ email: 'must be a well-formed email address' })
  })

  it('accepts message/error aliases and an optional code', () => {
    expect(mapErrorBody(409, { message: 'Email already in use' }).message).toBe(
      'Email already in use',
    )
    expect(mapErrorBody(400, { error: 'Bad input', code: 'bad_input' })).toMatchObject({
      status: 400,
      message: 'Bad input',
      code: 'bad_input',
    })
  })

  it('falls back to a status-based message for unknown bodies', () => {
    expect(mapErrorBody(404, { unexpected: true }).message).toBe(
      'The requested resource was not found.',
    )
    expect(mapErrorBody(418, 'teapot').message).toBe('Request failed with status 418.')
  })

  it('creates a transport error without an HTTP status', () => {
    const error = transportError()

    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBeUndefined()
    expect(error.code).toBe('network_error')
    expect(error.message).toMatch(/unable to reach the server/i)
  })
})
