import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Customer, CustomerPage } from '../../lib/api/customers'
import { configureApiClient } from '../../lib/api/client'
import { jsonResponse, stubFetch } from '../../test/fetchStub'
import { useCustomer, useCustomers } from './hooks'

const customer: Customer = {
  id: 'c-1',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  phone: '+44 20 7946 0958',
  status: 'ACTIVE',
  notes: null,
  createdAt: '2026-01-02T03:04:05Z',
  updatedAt: '2026-02-03T04:05:06Z',
}

const page: CustomerPage = {
  content: [customer],
  page: 0,
  size: 15,
  totalElements: 1,
  totalPages: 1,
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('customer hooks', () => {
  beforeEach(() => {
    configureApiClient({ getToken: () => null, onUnauthorized: null })
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('loads a page of customers and exposes its loading state', async () => {
    const request = deferred<Response>()
    const mock = stubFetch(() => request.promise)

    const { result } = renderHook(() => useCustomers({ page: 0, size: 15 }))

    expect(result.current.loading).toBe(true)
    expect(result.current.data).toBeNull()
    expect(result.current.error).toBeNull()
    expect(mock.mock.calls[0][0]).toBe('/api/customers?page=0&size=15')

    await act(async () => {
      request.resolve(jsonResponse(page))
      await request.promise
    })

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.data).toEqual(page)
    expect(result.current.error).toBeNull()
  })

  it('exposes list errors and retries through reload', async () => {
    let attempt = 0
    const mock = stubFetch(() => {
      attempt += 1
      return attempt === 1
        ? jsonResponse({ detail: 'Server unavailable' }, 500)
        : jsonResponse(page)
    })

    const { result } = renderHook(() => useCustomers({ q: 'ada' }))

    await waitFor(() => expect(result.current.error?.message).toBe('Server unavailable'))
    expect(result.current.loading).toBe(false)
    expect(result.current.data).toBeNull()

    act(() => result.current.reload())

    await waitFor(() => expect(result.current.data).toEqual(page))
    expect(result.current.error).toBeNull()
    expect(result.current.loading).toBe(false)
    expect(mock).toHaveBeenCalledTimes(2)
  })

  it('loads a single customer and exposes its loading state', async () => {
    const request = deferred<Response>()
    const mock = stubFetch(() => request.promise)

    const { result } = renderHook(() => useCustomer('c-1'))

    expect(result.current.loading).toBe(true)
    expect(result.current.data).toBeNull()
    expect(result.current.notFound).toBe(false)
    expect(result.current.error).toBeNull()
    expect(mock.mock.calls[0][0]).toBe('/api/customers/c-1')

    await act(async () => {
      request.resolve(jsonResponse(customer))
      await request.promise
    })

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.data).toEqual(customer)
    expect(result.current.notFound).toBe(false)
  })

  it('maps a 404 on customer detail to notFound instead of an error', async () => {
    const mock = stubFetch(() => jsonResponse({ detail: 'Customer not found' }, 404))

    const { result } = renderHook(() => useCustomer('missing-id'))

    await waitFor(() => expect(result.current.notFound).toBe(true))
    expect(result.current.loading).toBe(false)
    expect(result.current.data).toBeNull()
    expect(result.current.error).toBeNull()
    expect(mock.mock.calls[0][0]).toBe('/api/customers/missing-id')
  })

  it('aborts superseded requests and ignores stale responses', async () => {
    const first = deferred<Response>()
    const second = deferred<Response>()
    let calls = 0
    const mock = stubFetch(() => {
      calls += 1
      return calls === 1 ? first.promise : second.promise
    })
    const pageB: CustomerPage = { ...page, content: [{ ...customer, id: 'c-2', name: 'Grace Hopper' }] }

    const { result, rerender } = renderHook(
      ({ query }) => useCustomers(query),
      { initialProps: { query: { q: 'a', page: 0, size: 15 } } },
    )

    const firstSignal = mock.mock.calls[0][1]?.signal
    expect(firstSignal?.aborted).toBe(false)

    rerender({ query: { q: 'b', page: 0, size: 15 } })

    await waitFor(() => expect(mock).toHaveBeenCalledTimes(2))
    expect(firstSignal?.aborted).toBe(true)
    expect(mock.mock.calls[1][0]).toBe('/api/customers?q=b&page=0&size=15')

    await act(async () => {
      second.resolve(jsonResponse(pageB))
      await second.promise
    })
    await waitFor(() => expect(result.current.data).toEqual(pageB))

    await act(async () => {
      first.resolve(jsonResponse(page))
      await first.promise
    })

    expect(result.current.data?.content[0].id).toBe('c-2')
    expect(result.current.loading).toBe(false)
  })

  it('ignores a stale single-customer response after the id changes', async () => {
    const first = deferred<Response>()
    const second = deferred<Response>()
    let calls = 0
    const mock = stubFetch(() => {
      calls += 1
      return calls === 1 ? first.promise : second.promise
    })
    const updated = { ...customer, id: 'c-2', name: 'Grace Hopper' }

    const { result, rerender } = renderHook(({ id }) => useCustomer(id), {
      initialProps: { id: 'c-1' },
    })
    const firstSignal = mock.mock.calls[0][1]?.signal

    rerender({ id: 'c-2' })

    await waitFor(() => expect(mock).toHaveBeenCalledTimes(2))
    expect(firstSignal?.aborted).toBe(true)

    await act(async () => {
      second.resolve(jsonResponse(updated))
      await second.promise
    })
    await waitFor(() => expect(result.current.data).toEqual(updated))

    await act(async () => {
      first.resolve(jsonResponse(customer))
      await first.promise
    })

    expect(result.current.data?.id).toBe('c-2')
  })
})
