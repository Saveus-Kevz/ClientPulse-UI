import { useCallback, useEffect, useState } from 'react'
import {
  getCustomer,
  listCustomers,
  type Customer,
  type CustomerListQuery,
  type CustomerPage,
} from '../../lib/api/customers'
import { ApiError } from '../../lib/api/errors'

export interface CustomersResult {
  data: CustomerPage | null
  loading: boolean
  error: ApiError | null
  reload: () => void
}

export interface CustomerResult {
  data: Customer | null
  loading: boolean
  error: ApiError | null
  notFound: boolean
  reload: () => void
}

interface CustomersState {
  key: string
  data: CustomerPage | null
  loading: boolean
  error: ApiError | null
}

interface CustomerState {
  key: string | null
  data: Customer | null
  loading: boolean
  error: ApiError | null
  notFound: boolean
}

function asApiError(error: unknown, fallbackMessage: string): ApiError {
  return error instanceof ApiError ? error : new ApiError({ message: fallbackMessage })
}

function customerStateForKey(key: string | null): CustomerState {
  if (key === null) {
    return { key: null, data: null, loading: false, error: null, notFound: true }
  }
  return { key, data: null, loading: true, error: null, notFound: false }
}

export function useCustomers(query: CustomerListQuery): CustomersResult {
  const { q, status, page, size } = query
  const [reloadToken, setReloadToken] = useState(0)
  const reload = useCallback(() => setReloadToken((token) => token + 1), [])
  const requestKey = JSON.stringify([q ?? null, status ?? null, page ?? null, size ?? null, reloadToken])
  const [state, setState] = useState<CustomersState>(() => ({
    key: requestKey,
    data: null,
    loading: true,
    error: null,
  }))
  const current: CustomersState =
    state.key === requestKey
      ? state
      : { key: requestKey, data: null, loading: true, error: null }

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    listCustomers({ q, status, page, size }, { signal: controller.signal })
      .then((result) => {
        if (!active || controller.signal.aborted) return
        setState({ key: requestKey, data: result, loading: false, error: null })
      })
      .catch((caught: unknown) => {
        if (!active || controller.signal.aborted) return
        setState({
          key: requestKey,
          data: null,
          loading: false,
          error: asApiError(caught, 'Unable to load customers. Please try again.'),
        })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [q, status, page, size, requestKey])

  return { data: current.data, loading: current.loading, error: current.error, reload }
}

export function useCustomer(id: string | undefined): CustomerResult {
  const [reloadToken, setReloadToken] = useState(0)
  const reload = useCallback(() => setReloadToken((token) => token + 1), [])
  const requestKey = id ? JSON.stringify([id, reloadToken]) : null
  const [state, setState] = useState<CustomerState>(() => customerStateForKey(requestKey))
  const current = state.key === requestKey ? state : customerStateForKey(requestKey)

  useEffect(() => {
    if (!id || requestKey === null) return

    const controller = new AbortController()
    let active = true

    getCustomer(id, { signal: controller.signal })
      .then((result) => {
        if (!active || controller.signal.aborted) return
        setState({
          key: requestKey,
          data: result,
          loading: false,
          error: null,
          notFound: false,
        })
      })
      .catch((caught: unknown) => {
        if (!active || controller.signal.aborted) return
        if (caught instanceof ApiError && caught.status === 404) {
          setState({
            key: requestKey,
            data: null,
            loading: false,
            error: null,
            notFound: true,
          })
        } else {
          setState({
            key: requestKey,
            data: null,
            loading: false,
            error: asApiError(caught, 'Unable to load this customer. Please try again.'),
            notFound: false,
          })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [id, requestKey])

  return {
    data: current.data,
    loading: current.loading,
    error: current.error,
    notFound: current.notFound,
    reload,
  }
}
