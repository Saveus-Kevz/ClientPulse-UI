export interface ApiErrorInit {
  status?: number
  code?: string
  message: string
  details?: Record<string, string>
}

/**
 * The single error type surfaced by the API client. `status` is absent when the
 * request never received an HTTP response (for example a network failure).
 */
export class ApiError extends Error {
  readonly status?: number
  readonly code?: string
  readonly details?: Record<string, string>

  constructor(init: ApiErrorInit) {
    super(init.message)
    this.name = 'ApiError'
    this.status = init.status
    this.code = init.code
    this.details = init.details
  }
}

const FALLBACK_MESSAGES: Record<number, string> = {
  400: 'The request was invalid.',
  401: 'Authentication failed.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource was not found.',
  409: 'That value is already in use.',
  500: 'The server encountered an error.',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function nonEmptyString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value : undefined
}

function fallbackMessageForStatus(status: number): string {
  return FALLBACK_MESSAGES[status] ?? `Request failed with status ${status}.`
}

function stringMap(value: unknown): Record<string, string> | undefined {
  if (!isRecord(value)) return undefined
  const entries = Object.entries(value).filter(
    (entry): entry is [string, string] => typeof entry[1] === 'string',
  )
  if (entries.length === 0) return undefined
  return Object.fromEntries(entries)
}

/**
 * Maps a backend error body to an ApiError. The backend emits RFC 9457
 * ProblemDetail bodies (`title`, `detail`, optional `errors` field map), but
 * `message` / `error` are accepted as best-effort aliases for other payloads.
 */
export function mapErrorBody(status: number, body: unknown): ApiError {
  if (!isRecord(body)) {
    return new ApiError({ status, message: fallbackMessageForStatus(status) })
  }

  const message =
    nonEmptyString(body.detail) ??
    nonEmptyString(body.message) ??
    nonEmptyString(body.error) ??
    nonEmptyString(body.title) ??
    fallbackMessageForStatus(status)
  const code = nonEmptyString(body.code)
  const details = stringMap(body.errors) ?? stringMap(body.details)

  return new ApiError({
    status,
    message,
    ...(code === undefined ? {} : { code }),
    ...(details === undefined ? {} : { details }),
  })
}

export function transportError(): ApiError {
  return new ApiError({
    code: 'network_error',
    message: 'Unable to reach the server. Check your connection and try again.',
  })
}
