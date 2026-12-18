import { createContext } from 'react'
import type { Credentials, UserResponse } from '../../lib/api/auth'

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'

export interface AuthContextValue {
  user: UserResponse | null
  token: string | null
  status: AuthStatus
  login: (credentials: Credentials) => Promise<void>
  register: (credentials: Credentials) => Promise<void>
  logout: () => void
  sessionExpired: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
