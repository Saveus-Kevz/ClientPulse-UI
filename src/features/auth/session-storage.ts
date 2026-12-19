import type { AuthResponse, UserResponse } from '../../lib/api/auth'

/** Single namespaced key holding the whole client session. */
export const AUTH_STORAGE_KEY = 'clientpulse.auth.session'

export interface StoredSession {
  token: string
  /** Absolute epoch milliseconds derived from AuthResponse.expiresInSeconds. */
  expiresAt: number
  user: UserResponse
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isStoredSession(value: unknown): value is StoredSession {
  if (!isRecord(value)) return false
  const { token, expiresAt, user } = value
  if (typeof token !== 'string' || token.length === 0) return false
  if (typeof expiresAt !== 'number' || !Number.isFinite(expiresAt)) return false
  if (!isRecord(user)) return false
  return (
    typeof user.id === 'string' &&
    typeof user.email === 'string' &&
    (user.role === 'USER' || user.role === 'ADMIN')
  )
}

/**
 * Returns the stored session only if it is well-formed and not past its expiry.
 * Corrupt or expired entries are discarded without contacting the backend.
 */
export function readStoredSession(now: number = Date.now()): StoredSession | null {
  const raw = localStorage.getItem(AUTH_STORAGE_KEY)
  if (raw === null) return null

  let parsed: unknown
  try {
    parsed = JSON.parse(raw) as unknown
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY)
    return null
  }

  if (!isStoredSession(parsed)) {
    localStorage.removeItem(AUTH_STORAGE_KEY)
    return null
  }

  if (parsed.expiresAt <= now) {
    localStorage.removeItem(AUTH_STORAGE_KEY)
    return null
  }

  return parsed
}

export function writeStoredSession(session: StoredSession): void {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
}

export function clearStoredSession(): void {
  localStorage.removeItem(AUTH_STORAGE_KEY)
}

export function sessionFromAuthResponse(
  response: AuthResponse,
  now: number = Date.now(),
): StoredSession {
  return {
    token: response.accessToken,
    expiresAt: now + response.expiresInSeconds * 1000,
    user: response.user,
  }
}
