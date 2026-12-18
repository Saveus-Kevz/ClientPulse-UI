import { ApiError, mapErrorBody, transportError } from './errors'

export interface ApiRequestOptions extends Omit<RequestInit, 'body' | 'headers'> {
  /** Serialized as JSON with a `Content-Type: application/json` header. */
  body?: unknown
  headers?: Record<string, string>
}

export interface ApiClientConfig {
  /** Returns the current bearer token, or null when no session is active. */
  getToken?: () => string | null
  /** Invoked exactly once whenever a request receives a `401` response. */
  onUnauthorized?: (() => void) | null
}

let tokenAccessor: () => string | null = () => null
let unauthorizedHandler: (() => void) | null = null

/**
 * Injects the auth layer's token accessor and unauthorized hook into the
 * module-level client without importing React state into this file.
 */
export function configureApiClient(config: ApiClientConfig): void {
  if (config.getToken !== undefined) tokenAccessor = config.getToken
  if (config.onUnauthorized !== undefined) unauthorizedHandler = config.onUnauthorized
}

function buildUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `/api${normalized}`
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return undefined
  try {
    return JSON.parse(text) as unknown
  } catch {
    return undefined
  }
}

/**
 * Performs a typed JSON request against the backend through the relative
 * `/api` prefix. Non-success responses and transport failures throw ApiError.
 */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { body, headers, ...init } = options
  const requestHeaders = new Headers(headers)

  let serializedBody: string | undefined
  if (body !== undefined) {
    if (!requestHeaders.has('Content-Type')) {
      requestHeaders.set('Content-Type', 'application/json')
    }
    serializedBody = JSON.stringify(body)
  }

  const token = tokenAccessor()
  if (token) {
    requestHeaders.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(buildUrl(path), {
      ...init,
      headers: requestHeaders,
      ...(serializedBody === undefined ? {} : { body: serializedBody }),
    })
  } catch {
    throw transportError()
  }

  if (!response.ok) {
    const parsed = await readBody(response)
    if (response.status === 401) {
      unauthorizedHandler?.()
    }
    throw mapErrorBody(response.status, parsed)
  }

  if (response.status === 204) {
    return undefined as T
  }

  const text = await response.text()
  if (!text) {
    return undefined as T
  }

  try {
    return JSON.parse(text) as T
  } catch {
    throw new ApiError({
      status: response.status,
      code: 'invalid_response',
      message: 'The server returned an unexpected response.',
    })
  }
}
