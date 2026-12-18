import { apiRequest } from './client'

export type UserRole = 'USER' | 'ADMIN'

export interface UserResponse {
  id: string
  email: string
  role: UserRole
}

export interface AuthResponse {
  accessToken: string
  tokenType: string
  expiresInSeconds: number
  user: UserResponse
}

export interface Credentials {
  email: string
  password: string
}

export function register(credentials: Credentials): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: credentials,
  })
}

export function login(credentials: Credentials): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: credentials,
  })
}

export function getCurrentUser(): Promise<UserResponse> {
  return apiRequest<UserResponse>('/auth/me')
}
