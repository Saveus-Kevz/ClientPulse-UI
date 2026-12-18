import { beforeEach, describe, expect, it } from 'vitest'
import {
  AUTH_STORAGE_KEY,
  clearStoredSession,
  readStoredSession,
  sessionFromAuthResponse,
  writeStoredSession,
  type StoredSession,
} from './session-storage'

const user = { id: 'u-1', email: 'ada@example.com', role: 'USER' as const }

describe('session storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('converts expiresInSeconds into an absolute expiry timestamp', () => {
    const session = sessionFromAuthResponse(
      { accessToken: 'jwt-token', tokenType: 'Bearer', expiresInSeconds: 3600, user },
      1_000,
    )

    expect(session).toEqual({
      token: 'jwt-token',
      expiresAt: 3_601_000,
      user,
    })
  })

  it('reads a well-formed, unexpired session', () => {
    const session: StoredSession = { token: 'jwt-token', expiresAt: 2_000, user }
    writeStoredSession(session)

    expect(readStoredSession(1_000)).toEqual(session)
  })

  it('discards expired, corrupt, and malformed entries', () => {
    writeStoredSession({ token: 'jwt-token', expiresAt: 1_000, user })
    expect(readStoredSession(1_000)).toBeNull()
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()

    localStorage.setItem(AUTH_STORAGE_KEY, '{not json')
    expect(readStoredSession()).toBeNull()
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()

    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ token: '', expiresAt: 9e15 }))
    expect(readStoredSession()).toBeNull()
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()
  })

  it('clears the stored session', () => {
    writeStoredSession({ token: 'jwt-token', expiresAt: 9e15, user })

    clearStoredSession()

    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()
  })
})
