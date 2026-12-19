import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RouteObject } from 'react-router-dom'
import type { Customer, CustomerPage } from '../../lib/api/customers'
import { jsonResponse, stubFetch } from '../../test/fetchStub'
import { renderRoutes } from '../../test/renderWithProviders'
import { CustomerListPage } from './CustomerListPage'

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

const page: CustomerPage = {
  content: [customer],
  page: 0,
  size: 15,
  totalElements: 1,
  totalPages: 1,
}

const testRoutes: RouteObject[] = [{ path: '/customers', element: <CustomerListPage /> }]

describe('CustomerListPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('loads customers, renders rows and result count, and links to create', async () => {
    const mock = stubFetch(() => jsonResponse(page))
    renderRoutes(testRoutes, { initialEntries: ['/customers'] })

    expect(await screen.findByRole('heading', { name: 'Customers' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'New customer' }).getAttribute('href')).toBe(
      '/customers/new',
    )
    expect(await screen.findByRole('link', { name: 'Ada Lovelace' })).toBeTruthy()
    expect(screen.getByText('ada@example.com')).toBeTruthy()
    expect(screen.getByText('1 customer total')).toBeTruthy()
    expect(screen.getByText('Page 1 of 1')).toBeTruthy()
    expect(mock.mock.calls[0][0]).toBe('/api/customers?page=0&size=15')
  })

  it('submits a search and resets pagination to the first page', async () => {
    const mock = stubFetch(() => jsonResponse(page))
    const { router } = renderRoutes(testRoutes, { initialEntries: ['/customers?page=2'] })

    await screen.findByRole('link', { name: 'Ada Lovelace' })
    expect(mock.mock.calls[0][0]).toBe('/api/customers?page=1&size=15')

    fireEvent.change(screen.getByLabelText('Search customers'), { target: { value: '  ada  ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))

    await waitFor(() => expect(mock).toHaveBeenCalledTimes(2))
    expect(mock.mock.calls[1][0]).toBe('/api/customers?q=ada&page=0&size=15')
    expect(new URLSearchParams(router.state.location.search).get('q')).toBe('ada')
    expect(new URLSearchParams(router.state.location.search).get('page')).toBeNull()
  })

  it('applies a status filter, combines it with search, and resets pagination', async () => {
    const mock = stubFetch(() => jsonResponse(page))
    const { router } = renderRoutes(testRoutes, {
      initialEntries: ['/customers?q=ada&page=2'],
    })

    await screen.findByRole('link', { name: 'Ada Lovelace' })
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'ACTIVE' } })

    await waitFor(() => expect(mock).toHaveBeenCalledTimes(2))
    expect(mock.mock.calls[1][0]).toBe(
      '/api/customers?q=ada&status=ACTIVE&page=0&size=15',
    )
    expect(new URLSearchParams(router.state.location.search).toString()).toBe(
      'q=ada&status=ACTIVE',
    )

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: '' } })
    await waitFor(() => expect(mock).toHaveBeenCalledTimes(3))
    expect(mock.mock.calls[2][0]).toBe('/api/customers?q=ada&page=0&size=15')
    expect(new URLSearchParams(router.state.location.search).toString()).toBe('q=ada')
  })

  it('paginates while preserving active search and status filters', async () => {
    const threePages: CustomerPage = { ...page, totalElements: 31, totalPages: 3 }
    const mock = stubFetch(() => jsonResponse(threePages))
    const { router } = renderRoutes(testRoutes, {
      initialEntries: ['/customers?q=ada&status=ACTIVE'],
    })

    await screen.findByRole('link', { name: 'Ada Lovelace' })
    expect(mock.mock.calls[0][0]).toBe('/api/customers?q=ada&status=ACTIVE&page=0&size=15')
    expect((screen.getByRole('button', { name: 'Previous' }) as HTMLButtonElement).disabled).toBe(
      true,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Next' }))

    await waitFor(() => expect(mock).toHaveBeenCalledTimes(2))
    expect(mock.mock.calls[1][0]).toBe('/api/customers?q=ada&status=ACTIVE&page=1&size=15')
    expect(new URLSearchParams(router.state.location.search).get('page')).toBe('2')
    await screen.findByText('Page 2 of 3')

    fireEvent.click(screen.getByRole('button', { name: 'Previous' }))

    await waitFor(() => expect(mock).toHaveBeenCalledTimes(3))
    expect(mock.mock.calls[2][0]).toBe('/api/customers?q=ada&status=ACTIVE&page=0&size=15')
    expect(new URLSearchParams(router.state.location.search).get('page')).toBeNull()
    expect(new URLSearchParams(router.state.location.search).get('q')).toBe('ada')
  })

  it('restores the search, status, and page from a deep link and ignores invalid URL values', async () => {
    const mock = stubFetch(() => jsonResponse({ ...page, page: 1, totalPages: 2 }))
    const { router } = renderRoutes(testRoutes, {
      initialEntries: ['/customers?q=grace&status=LEAD&page=2'],
    })

    await screen.findByRole('link', { name: 'Ada Lovelace' })
    expect(mock.mock.calls[0][0]).toBe('/api/customers?q=grace&status=LEAD&page=1&size=15')
    expect((screen.getByLabelText('Search customers') as HTMLInputElement).value).toBe('grace')
    expect((screen.getByLabelText('Status') as HTMLSelectElement).value).toBe('LEAD')

    cleanup()
    const secondMock = stubFetch(() => jsonResponse(page))
    renderRoutes(testRoutes, { initialEntries: ['/customers?page=abc&status=BOGUS'] })

    await screen.findByRole('link', { name: 'Ada Lovelace' })
    expect(secondMock.mock.calls[0][0]).toBe('/api/customers?page=0&size=15')
    expect((screen.getByLabelText('Status') as HTMLSelectElement).value).toBe('')
    expect(router.state.location.pathname).toBe('/customers')
  })

  it('shows an empty state when no customers match', async () => {
    stubFetch(() =>
      jsonResponse({ content: [], page: 0, size: 15, totalElements: 0, totalPages: 0 }),
    )
    renderRoutes(testRoutes, { initialEntries: ['/customers?q=nobody'] })

    expect(await screen.findByText('No customers match this view.')).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Ada Lovelace' })).toBeNull()
    expect(screen.getByText('0 customers total')).toBeTruthy()
  })

  it('shows an error and retries the list request', async () => {
    let attempt = 0
    const mock = stubFetch(() => {
      attempt += 1
      return attempt === 1
        ? jsonResponse({ detail: 'Server unavailable' }, 500)
        : jsonResponse(page)
    })
    renderRoutes(testRoutes, { initialEntries: ['/customers'] })

    expect((await screen.findByRole('alert')).textContent).toContain('Server unavailable')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByRole('link', { name: 'Ada Lovelace' })).toBeTruthy()
    expect(mock).toHaveBeenCalledTimes(2)
    expect(mock.mock.calls[1][0]).toBe('/api/customers?page=0&size=15')
  })
})
