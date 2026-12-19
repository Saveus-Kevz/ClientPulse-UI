import { apiRequest } from './client'

export type CustomerStatus = 'LEAD' | 'ACTIVE' | 'INACTIVE'

export interface Customer {
  id: string
  name: string
  email: string | null
  phone: string | null
  status: CustomerStatus
  notes: string | null
  createdAt: string
  updatedAt: string
}

export interface CustomerInput {
  name: string
  email: string | null
  phone: string | null
  status: CustomerStatus
  notes: string | null
}

export interface CustomerPage {
  content: Customer[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface CustomerListQuery {
  q?: string | null
  status?: CustomerStatus | null
  page?: number
  size?: number
}

export interface CustomerRequestOptions {
  signal?: AbortSignal
}

export function listCustomers(
  query: CustomerListQuery = {},
  options: CustomerRequestOptions = {},
): Promise<CustomerPage> {
  const params = new URLSearchParams()
  const q = query.q?.trim()
  if (q) params.set('q', q)
  if (query.status) params.set('status', query.status)
  if (typeof query.page === 'number' && Number.isInteger(query.page) && query.page >= 0) {
    params.set('page', String(query.page))
  }
  if (typeof query.size === 'number' && Number.isInteger(query.size) && query.size > 0) {
    params.set('size', String(query.size))
  }
  const search = params.toString()
  return apiRequest<CustomerPage>(search ? `/customers?${search}` : '/customers', {
    signal: options.signal,
  })
}

export function getCustomer(
  id: string,
  options: CustomerRequestOptions = {},
): Promise<Customer> {
  return apiRequest<Customer>(`/customers/${encodeURIComponent(id)}`, {
    signal: options.signal,
  })
}

export function createCustomer(input: CustomerInput): Promise<Customer> {
  return apiRequest<Customer>('/customers', {
    method: 'POST',
    body: input,
  })
}

export function updateCustomer(id: string, input: CustomerInput): Promise<Customer> {
  return apiRequest<Customer>(`/customers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: input,
  })
}

export function deleteCustomer(id: string): Promise<void> {
  return apiRequest<void>(`/customers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}
