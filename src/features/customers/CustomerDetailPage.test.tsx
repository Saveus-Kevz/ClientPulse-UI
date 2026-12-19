import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RouteObject } from 'react-router-dom'
import type { Customer } from '../../lib/api/customers'
import { jsonResponse, emptyResponse, stubFetch } from '../../test/fetchStub'
import { renderRoutes } from '../../test/renderWithProviders'
import { AUTH_STORAGE_KEY } from '../auth/session-storage'
import { CustomerDetailPage } from './CustomerDetailPage'
import { formatTimestamp } from './format'

const customer: Customer = {
  id: 'c-1',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  phone: '+44 20 7946 0958',
  status: 'ACTIVE',
  notes: 'Priority account',
  createdAt: '2026-01-02T03:04:05Z',
  updatedAt: '2026-02-03T04:05:06Z',
}

const detailRoutes: RouteObject[] = [
  { path: '/customers/:id', element: <CustomerDetailPage /> },
  { path: '/customers', element: <h1>Customer list stub</h1> },
]

function seedSession(role: 'USER' | 'ADMIN') {
  const user = { id: `u-${role.toLowerCase()}`, email: `${role.toLowerCase()}@example.com`, role }
  localStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({ token: 'stored-token', expiresAt: Date.now() + 60_000, user }),
  )
  return user
}

describe('CustomerDetailPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('loads and displays customer fields, timestamps, status, and action links', async () => {
    const mock = stubFetch(() => jsonResponse(customer))
    renderRoutes(detailRoutes, { initialEntries: ['/customers/c-1'] })

    expect(
      await screen.findByRole('heading', { name: 'Ada Lovelace' }),
    ).toBeTruthy()
    expect(mock.mock.calls[0][0]).toBe('/api/customers/c-1')
    expect(screen.getByText('ACTIVE')).toBeTruthy()
    expect(screen.getByText('ada@example.com')).toBeTruthy()
    expect(screen.getByText('+44 20 7946 0958')).toBeTruthy()
    expect(screen.getByText('Priority account')).toBeTruthy()

    const created = document.querySelector(`time[datetime="${customer.createdAt}"]`)
    const updated = document.querySelector(`time[datetime="${customer.updatedAt}"]`)
    expect(created?.textContent).toBe(formatTimestamp(customer.createdAt))
    expect(updated?.textContent).toBe(formatTimestamp(customer.updatedAt))

    expect(screen.getByRole('link', { name: 'Back to customers' }).getAttribute('href')).toBe(
      '/customers',
    )
    expect(screen.getByRole('link', { name: 'Edit customer' }).getAttribute('href')).toBe(
      '/customers/c-1/edit',
    )
  })

  it('shows an em dash for missing optional fields', async () => {
    stubFetch(() =>
      jsonResponse({ ...customer, email: null, phone: null, notes: null }),
    )
    renderRoutes(detailRoutes, { initialEntries: ['/customers/c-1'] })

    expect(await screen.findByRole('heading', { name: 'Ada Lovelace' })).toBeTruthy()
    expect(screen.getAllByText('—')).toHaveLength(3)
  })

  it('shows a loading state while the customer is being fetched', async () => {
    let resolveRequest!: (response: Response) => void
    const pending = new Promise<Response>((resolve) => {
      resolveRequest = resolve
    })
    stubFetch(() => pending)
    renderRoutes(detailRoutes, { initialEntries: ['/customers/c-1'] })

    expect(screen.getByRole('status').textContent).toContain('Loading customer')
    expect(screen.queryByRole('heading', { name: 'Ada Lovelace' })).toBeNull()

    await act(async () => {
      resolveRequest(jsonResponse(customer))
      await pending
    })

    expect(await screen.findByRole('heading', { name: 'Ada Lovelace' })).toBeTruthy()
  })

  it('shows a not-found state with a link back to the list for a 404', async () => {
    stubFetch(() => jsonResponse({ detail: 'Customer not found' }, 404))
    renderRoutes(detailRoutes, { initialEntries: ['/customers/unknown'] })

    expect(await screen.findByRole('heading', { name: 'Customer not found' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Back to customers' }).getAttribute('href')).toBe(
      '/customers',
    )
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('shows a load error and retries the detail request', async () => {
    let attempt = 0
    const mock = stubFetch(() => {
      attempt += 1
      return attempt === 1
        ? jsonResponse({ detail: 'Server unavailable' }, 500)
        : jsonResponse(customer)
    })
    renderRoutes(detailRoutes, { initialEntries: ['/customers/c-1'] })

    expect((await screen.findByRole('alert')).textContent).toContain('Server unavailable')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByRole('heading', { name: 'Ada Lovelace' })).toBeTruthy()
    expect(mock).toHaveBeenCalledTimes(2)
    expect(mock.mock.calls[1][0]).toBe('/api/customers/c-1')
  })

  it('hides delete actions from non-administrators', async () => {
    const user = seedSession('USER')
    stubFetch((input) =>
      String(input) === '/api/auth/me' ? jsonResponse(user) : jsonResponse(customer),
    )

    renderRoutes(detailRoutes, { initialEntries: ['/customers/c-1'] })

    expect(await screen.findByRole('heading', { name: 'Ada Lovelace' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Delete customer' })).toBeNull()
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('lets an administrator open and cancel deletion without sending a request', async () => {
    const admin = seedSession('ADMIN')
    const mock = stubFetch((input) =>
      String(input) === '/api/auth/me' ? jsonResponse(admin) : jsonResponse(customer),
    )
    renderRoutes(detailRoutes, { initialEntries: ['/customers/c-1'] })

    expect(await screen.findByRole('heading', { name: 'Ada Lovelace' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Delete customer' }))

    const dialog = screen.getByRole('alertdialog', { name: 'Delete customer?' })
    expect(dialog.textContent).toContain('Ada Lovelace')
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Delete' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(screen.getByRole('button', { name: 'Delete customer' })).toBeTruthy()
    expect(mock.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(false)
  })

  it('lets an administrator confirm deletion, disables actions while pending, and returns to the list', async () => {
    const admin = seedSession('ADMIN')
    let resolveDelete!: (response: Response) => void
    const deleteResponse = new Promise<Response>((resolve) => {
      resolveDelete = resolve
    })
    const mock = stubFetch((input, init) => {
      const url = String(input)
      if (url === '/api/auth/me') return jsonResponse(admin)
      if (init?.method === 'DELETE') return deleteResponse
      return jsonResponse(customer)
    })
    const { router } = renderRoutes(detailRoutes, { initialEntries: ['/customers/c-1'] })

    expect(await screen.findByRole('heading', { name: 'Ada Lovelace' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Delete customer' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

    expect((screen.getByRole('button', { name: 'Deleting…' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
    expect((screen.getByRole('button', { name: 'Cancel' }) as HTMLButtonElement).disabled).toBe(
      true,
    )

    const deleteCall = mock.mock.calls.find(([, init]) => init?.method === 'DELETE')
    expect(deleteCall?.[0]).toBe('/api/customers/c-1')

    await act(async () => {
      resolveDelete(emptyResponse(204))
      await deleteResponse
    })

    expect(await screen.findByRole('heading', { name: 'Customer list stub' })).toBeTruthy()
    expect(router.state.location.pathname).toBe('/customers')
    expect(mock.mock.calls.filter(([, init]) => init?.method === 'DELETE')).toHaveLength(1)
  })

  it('shows an alert and stays on the detail page when deletion fails', async () => {
    const admin = seedSession('ADMIN')
    stubFetch((input, init) => {
      const url = String(input)
      if (url === '/api/auth/me') return jsonResponse(admin)
      if (init?.method === 'DELETE') {
        return jsonResponse({ detail: 'You do not have permission to delete customers.' }, 403)
      }
      return jsonResponse(customer)
    })
    const { router } = renderRoutes(detailRoutes, { initialEntries: ['/customers/c-1'] })

    expect(await screen.findByRole('heading', { name: 'Ada Lovelace' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Delete customer' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

    expect((await screen.findByRole('alert')).textContent).toContain(
      'You do not have permission to delete customers.',
    )
    expect(screen.getByRole('heading', { name: 'Ada Lovelace' })).toBeTruthy()
    expect(screen.getByRole('alertdialog', { name: 'Delete customer?' })).toBeTruthy()
    expect(router.state.location.pathname).toBe('/customers/c-1')
    expect((screen.getByRole('button', { name: 'Cancel' }) as HTMLButtonElement).disabled).toBe(
      false,
    )
  })
})
