import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  getCurrentUser,
  login as loginRequest,
  register as registerRequest,
  type AuthResponse,
  type Credentials,
} from '../../lib/api/auth'
import { configureApiClient } from '../../lib/api/client'
import { AuthContext, type AuthContextValue, type AuthStatus } from './auth-context'
import {
  clearStoredSession,
  readStoredSession,
  sessionFromAuthResponse,
  writeStoredSession,
} from './session-storage'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [initialSession] = useState(() => readStoredSession())
  const [token, setToken] = useState<string | null>(initialSession?.token ?? null)
  const [user, setUser] = useState(initialSession?.user ?? null)
  const [status, setStatus] = useState<AuthStatus>(
    initialSession ? 'loading' : 'unauthenticated',
  )
  const tokenRef = useRef<string | null>(initialSession?.token ?? null)

  const clearSession = useCallback(() => {
    clearStoredSession()
    tokenRef.current = null
    setToken(null)
    setUser(null)
    setStatus('unauthenticated')
  }, [])

  const sessionExpired = useCallback(() => {
    clearSession()
  }, [clearSession])

  const logout = useCallback(() => {
    clearSession()
  }, [clearSession])

  const applyAuthResponse = useCallback((response: AuthResponse) => {
    const session = sessionFromAuthResponse(response)
    writeStoredSession(session)
    tokenRef.current = session.token
    setToken(session.token)
    setUser(session.user)
    setStatus('authenticated')
  }, [])

  const login = useCallback(
    async (credentials: Credentials) => {
      const response = await loginRequest(credentials)
      applyAuthResponse(response)
    },
    [applyAuthResponse],
  )

  const register = useCallback(
    async (credentials: Credentials) => {
      const response = await registerRequest(credentials)
      applyAuthResponse(response)
    },
    [applyAuthResponse],
  )

  useEffect(() => {
    configureApiClient({
      getToken: () => tokenRef.current,
      onUnauthorized: sessionExpired,
    })
    return () => {
      configureApiClient({ getToken: () => null, onUnauthorized: null })
    }
  }, [sessionExpired])

  useEffect(() => {
    if (!initialSession) return
    let cancelled = false

    getCurrentUser()
      .then((currentUser) => {
        if (cancelled) return
        setUser(currentUser)
        setStatus('authenticated')
      })
      .catch(() => {
        if (cancelled) return
        clearSession()
      })

    return () => {
      cancelled = true
    }
  }, [initialSession, clearSession])

  const value: AuthContextValue = {
    user,
    token,
    status,
    login,
    register,
    logout,
    sessionExpired,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
