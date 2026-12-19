import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RouteObject } from 'react-router-dom'
import type { Customer } from '../../lib/api/customers'
import { jsonResponse, stubFetch } from '../../test/fetchStub'
import { renderRoutes } from '../../test/renderWithProviders'
import { CustomerEditPage } from './CustomerEditPage'

const customer: Customer = {
  id: 'c-1',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  phone: '+44 20 7946 0958',
  status: 'ACTIVE',
  notes: 'Priority account',
  createdAt: '2026-02-03T04:05:06Z',
  updatedAt: '2026-02-04T04:05:06Z',
}

const routes: RouteObject[] = [
  { path: '/customers/:id/edit', element: <CustomerEditPage /> },
  { path: '/customers/:id', element: <h1>Customer detail stub</h1> },
  { path: '/customers', element: <h1>Customer list stub</h1> },
]

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

describe('CustomerEditPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('shows a loading state, then prefills the form with the current customer', async () => {
    const mock = stubFetch(() => jsonResponse(customer))
    renderRoutes(routes, { initialEntries: ['/customers/c-1/edit'] })

    expect(screen.getByRole('status').textContent).toContain('Loading customer')
    expect(await screen.findByRole('heading', { name: 'Edit customer' })).toBeTruthy()
    expect(mock.mock.calls[0][0]).toBe('/api/customers/c-1')

    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Ada Lovelace')
    expect((screen.getByLabelText('Email') as HTMLInputElement).value).toBe('ada@example.com')
    expect((screen.getByLabelText('Phone') as HTMLInputElement).value).toBe('+44 20 7946 0958')
    expect((screen.getByLabelText('Status') as HTMLSelectElement).value).toBe('ACTIVE')
    expect((screen.getByLabelText('Notes') as HTMLTextAreaElement).value).toBe('Priority account')
    expect(screen.getByRole('link', { name: 'Back to customer' }).getAttribute('href')).toBe(
      '/customers/c-1',
    )
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeTruthy()
  })

  it('submits normalized edits and navigates back to the detail screen', async () => {
    const updated: Customer = {
      ...customer,
      name: 'Ada Byron',
      email: null,
      phone: null,
      status: 'INACTIVE',
      notes: null,
      updatedAt: '2026-02-05T04:05:06Z',
    }
    const mock = stubFetch((_input, init) =>
      init?.method === 'PUT' ? jsonResponse(updated) : jsonResponse(customer),
    )
    const { router } = renderRoutes(routes, { initialEntries: ['/customers/c-1/edit'] })

    await screen.findByRole('heading', { name: 'Edit customer' })
    fill('Name', '  Ada Byron  ')
    fill('Email', '   ')
    fill('Phone', '')
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'INACTIVE' } })
    fill('Notes', '  ')
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('heading', { name: 'Customer detail stub' })).toBeTruthy()
    expect(router.state.location.pathname).toBe('/customers/c-1')

    const putCall = mock.mock.calls.find((call) => call[1]?.method === 'PUT')
    expect(putCall?.[0]).toBe('/api/customers/c-1')
    expect(JSON.parse(String(putCall?.[1]?.body))).toEqual({
      name: 'Ada Byron',
      email: null,
      phone: null,
      status: 'INACTIVE',
      notes: null,
    })
  })

  it('renders the not-found state for an unknown customer', async () => {
    stubFetch(() =>
      jsonResponse(
        {
          title: 'Not Found',
          status: 404,
          detail: 'Customer not found',
        },
        404,
      ),
    )
    renderRoutes(routes, { initialEntries: ['/customers/missing/edit'] })

    expect(await screen.findByRole('heading', { name: 'Customer not found' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Back to customers' }).getAttribute('href')).toBe(
      '/customers',
    )
    expect(screen.queryByRole('button', { name: 'Save changes' })).toBeNull()
  })

  it('shows a load error and reloads the customer on retry', async () => {
    let calls = 0
    stubFetch(() => {
      calls += 1
      if (calls === 1) {
        return jsonResponse(
          { title: 'Server Error', status: 500, detail: 'Unable to load customer' },
          500,
        )
      }
      return jsonResponse(customer)
    })
    renderRoutes(routes, { initialEntries: ['/customers/c-1/edit'] })

    expect((await screen.findByRole('alert')).textContent).toContain('Unable to load customer')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByRole('heading', { name: 'Edit customer' })).toBeTruthy()
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Ada Lovelace')
    expect(calls).toBe(2)
  })

  it('preserves typed input and shows errors when the update is rejected', async () => {
    stubFetch((_input, init) => {
      if (init?.method === 'PUT') {
        return jsonResponse(
          {
            title: 'Customer Email Already Exists',
            status: 409,
            detail: 'A customer with this email already exists',
          },
          409,
        )
      }
      return jsonResponse(customer)
    })
    const { router } = renderRoutes(routes, { initialEntries: ['/customers/c-1/edit'] })

    await screen.findByRole('heading', { name: 'Edit customer' })
    fill('Name', 'Ada Byron')
    fill('Email', 'taken@example.com')
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect((await screen.findByRole('alert')).textContent).toBe(
      'A customer with this email already exists',
    )
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Ada Byron')
    expect((screen.getByLabelText('Email') as HTMLInputElement).value).toBe('taken@example.com')
    expect(router.state.location.pathname).toBe('/customers/c-1/edit')
    await waitFor(() =>
      expect((screen.getByRole('button', { name: 'Save changes' }) as HTMLButtonElement).disabled).toBe(
        false,
      ),
    )
  })
})
