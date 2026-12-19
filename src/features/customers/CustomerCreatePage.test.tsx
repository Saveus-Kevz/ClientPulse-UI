import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RouteObject } from 'react-router-dom'
import type { Customer } from '../../lib/api/customers'
import { jsonResponse, stubFetch } from '../../test/fetchStub'
import { renderRoutes } from '../../test/renderWithProviders'
import { CustomerCreatePage } from './CustomerCreatePage'

const created: Customer = {
  id: 'c-new',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  phone: null,
  status: 'ACTIVE',
  notes: null,
  createdAt: '2026-02-03T04:05:06Z',
  updatedAt: '2026-02-03T04:05:06Z',
}

const createRoutes: RouteObject[] = [
  { path: '/customers/new', element: <CustomerCreatePage /> },
  { path: '/customers/:id', element: <h1>Customer detail stub</h1> },
]

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

describe('CustomerCreatePage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('renders a blank form with the default LEAD status and a back link', () => {
    renderRoutes(createRoutes, { initialEntries: ['/customers/new'] })

    expect(screen.getByRole('heading', { name: 'New customer' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Back to customers' }).getAttribute('href')).toBe(
      '/customers',
    )
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('')
    expect((screen.getByLabelText('Email') as HTMLInputElement).value).toBe('')
    expect((screen.getByLabelText('Phone') as HTMLInputElement).value).toBe('')
    expect((screen.getByLabelText('Status') as HTMLSelectElement).value).toBe('LEAD')
    expect((screen.getByLabelText('Notes') as HTMLTextAreaElement).value).toBe('')
    expect(screen.getByRole('button', { name: 'Create customer' })).toBeTruthy()
  })

  it('creates a customer and navigates to the new detail screen', async () => {
    const mock = stubFetch(() => jsonResponse(created, 201))
    const { router } = renderRoutes(createRoutes, { initialEntries: ['/customers/new'] })

    fill('Name', 'Ada Lovelace')
    fill('Email', 'ada@example.com')
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'ACTIVE' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create customer' }))

    expect(await screen.findByRole('heading', { name: 'Customer detail stub' })).toBeTruthy()
    expect(router.state.location.pathname).toBe('/customers/c-new')
    expect(mock.mock.calls[0][0]).toBe('/api/customers')
    expect(mock.mock.calls[0][1]?.method).toBe('POST')
    expect(JSON.parse(String(mock.mock.calls[0][1]?.body))).toEqual({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      phone: null,
      status: 'ACTIVE',
      notes: null,
    })
  })

  it('keeps typed input and shows the backend reason when creation is rejected', async () => {
    const mock = stubFetch(() =>
      jsonResponse(
        {
          title: 'Customer Email Already Exists',
          status: 409,
          detail: 'A customer with this email already exists',
        },
        409,
      ),
    )
    const { router } = renderRoutes(createRoutes, { initialEntries: ['/customers/new'] })

    fill('Name', 'Ada Lovelace')
    fill('Email', 'ada@example.com')
    fill('Notes', 'Priority account')
    fireEvent.click(screen.getByRole('button', { name: 'Create customer' }))

    expect((await screen.findByRole('alert')).textContent).toBe(
      'A customer with this email already exists',
    )
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Ada Lovelace')
    expect((screen.getByLabelText('Email') as HTMLInputElement).value).toBe('ada@example.com')
    expect((screen.getByLabelText('Notes') as HTMLTextAreaElement).value).toBe(
      'Priority account',
    )
    expect(router.state.location.pathname).toBe('/customers/new')
    expect(mock).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(mock.mock.calls[0][1]?.method).toBe('POST'))
  })
})
