import { vi } from 'vitest'

export type FetchHandler = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Response | Promise<Response>

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

export function emptyResponse(status = 204): Response {
  return new Response(null, { status })
}

/**
 * Stubs global fetch with a handler and returns the Vitest mock so tests can
 * inspect the URL, method, headers, and body of every request.
 */
export function stubFetch(handler: FetchHandler) {
  const mock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) =>
    handler(input, init),
  )
  vi.stubGlobal('fetch', mock)
  return mock
}
