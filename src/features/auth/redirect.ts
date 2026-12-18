interface LocationState {
  from?: { pathname?: string; search?: string; hash?: string }
}

/** Resolves the post-auth destination carried by a protected-route redirect. */
export function redirectTarget(state: unknown): string {
  if (typeof state !== 'object' || state === null) return '/'
  const from = (state as LocationState).from
  const pathname = from?.pathname
  if (
    typeof pathname !== 'string' ||
    !pathname.startsWith('/') ||
    pathname === '/login' ||
    pathname === '/register'
  ) {
    return '/'
  }
  const search = typeof from?.search === 'string' ? from.search : ''
  const hash = typeof from?.hash === 'string' ? from.hash : ''
  return `${pathname}${search}${hash}`
}
