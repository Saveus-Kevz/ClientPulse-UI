import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyResponse, jsonResponse, stubFetch } from '../../test/fetchStub'
import { configureApiClient } from './client'
import {
  createCustomer,
  deleteCustomer,
  getCustomer,
  listCustomers,
  updateCustomer,
  type Customer,
  type CustomerInput,
  type CustomerPage,
} from './customers'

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
  page: 1,
  size: 15,
  totalElements: 1,
  totalPages: 2,
}

const input: CustomerInput = {
  name: '  Ada Lovelace  ',
  email: 'ada@example.com',
  phone: null,
  status: 'ACTIVE',
  notes: null,
}

describe('customers API', () => {
  beforeEach(() => {
    configureApiClient({ getToken: () => null, onUnauthorized: null })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('lists customers with serialized filters and pagination', async () => {
    const mock = stubFetch(() => jsonResponse(page))

    const result = await listCustomers({
      q: '  ada  ',
      status: 'ACTIVE',
      page: 1,
      size: 15,
    })

    expect(mock.mock.calls[0][0]).toBe('/api/customers?q=ada&status=ACTIVE&page=1&size=15')
    expect(mock.mock.calls[0][1]?.method).toBeUndefined()
    expect(result).toEqual(page)
  })

  it('omits blank filters and requests the bare customers path', async () => {
    const mock = stubFetch(() => jsonResponse({ ...page, content: [] }))

    await listCustomers()
    await listCustomers({ q: '   ', status: null })

    expect(mock.mock.calls[0][0]).toBe('/api/customers')
    expect(mock.mock.calls[1][0]).toBe('/api/customers')
  })

  it('gets a single customer by id', async () => {
    const mock = stubFetch(() => jsonResponse(customer))

    const result = await getCustomer('c-1')

    expect(mock.mock.calls[0][0]).toBe('/api/customers/c-1')
    expect(mock.mock.calls[0][1]?.method).toBeUndefined()
    expect(result).toEqual(customer)
  })

  it('creates a customer with POST and a JSON body', async () => {
    const mock = stubFetch(() => jsonResponse(customer, 201))

    const result = await createCustomer(input)

    expect(mock.mock.calls[0][0]).toBe('/api/customers')
    expect(mock.mock.calls[0][1]?.method).toBe('POST')
    expect(new Headers(mock.mock.calls[0][1]?.headers).get('Content-Type')).toBe(
      'application/json',
    )
    expect(JSON.parse(String(mock.mock.calls[0][1]?.body))).toEqual(input)
    expect(result).toEqual(customer)
  })

  it('updates a customer with PUT and a JSON body', async () => {
    const mock = stubFetch(() => jsonResponse({ ...customer, name: 'Ada Byron' }))

    const result = await updateCustomer('c-1', input)

    expect(mock.mock.calls[0][0]).toBe('/api/customers/c-1')
    expect(mock.mock.calls[0][1]?.method).toBe('PUT')
    expect(JSON.parse(String(mock.mock.calls[0][1]?.body))).toEqual(input)
    expect(result.name).toBe('Ada Byron')
  })

  it('deletes a customer and resolves on a 204 response', async () => {
    const mock = stubFetch(() => emptyResponse())

    await expect(deleteCustomer('c-1')).resolves.toBeUndefined()
    expect(mock.mock.calls[0][0]).toBe('/api/customers/c-1')
    expect(mock.mock.calls[0][1]?.method).toBe('DELETE')
  })

  it('propagates backend errors as ApiError', async () => {
    stubFetch(() =>
      jsonResponse(
        {
          title: 'Customer Email Already Exists',
          status: 409,
          detail: 'A customer with this email already exists',
        },
        409,
      ),
    )

    await expect(createCustomer(input)).rejects.toMatchObject({
      name: 'ApiError',
      status: 409,
      message: 'A customer with this email already exists',
    })
  })
})
