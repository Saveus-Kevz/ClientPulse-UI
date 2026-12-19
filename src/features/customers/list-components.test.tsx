import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Customer } from '../../lib/api/customers'
import { renderWithProviders } from '../../test/renderWithProviders'
import { CustomerFilterForm } from './CustomerFilterForm'
import { CustomerListEmpty, CustomerListError, CustomerListLoading } from './CustomerListStates'
import { CustomerTable } from './CustomerTable'
import { Pagination } from './Pagination'
import { StatusBadge } from './StatusBadge'

const customers: Customer[] = [
  {
    id: 'c-1',
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    phone: '+44 20 7946 0958',
    status: 'ACTIVE',
    notes: 'Priority account',
    createdAt: '2026-01-02T03:04:05Z',
    updatedAt: '2026-02-03T04:05:06Z',
  },
  {
    id: 'c-2',
    name: 'Grace Hopper',
    email: null,
    phone: null,
    status: 'LEAD',
    notes: null,
    createdAt: '2026-01-05T03:04:05Z',
    updatedAt: '2026-01-06T04:05:06Z',
  },
]

afterEach(() => {
  cleanup()
})

describe('customer list components', () => {
  it('renders status badges with distinct token colors and status text', () => {
    render(
      <div>
        <StatusBadge status="ACTIVE" />
        <StatusBadge status="LEAD" />
        <StatusBadge status="INACTIVE" />
      </div>,
    )

    expect(screen.getByText('ACTIVE').className).toContain('text-success')
    expect(screen.getByText('LEAD').className).toContain('text-warning')
    expect(screen.getByText('INACTIVE').className).toContain('text-neutral-600')
  })

  it('renders a responsive customer table with detail links and em dashes for missing values', () => {
    renderWithProviders(<CustomerTable customers={customers} />)

    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeTruthy()
    expect(screen.getByRole('columnheader', { name: 'Status' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ada Lovelace' }).getAttribute('href')).toBe(
      '/customers/c-1',
    )
    expect(screen.getByText('ada@example.com')).toBeTruthy()
    expect(screen.getByText('+44 20 7946 0958')).toBeTruthy()
    expect(screen.getByText('ACTIVE')).toBeTruthy()
    expect(screen.getByText('Grace Hopper')).toBeTruthy()
    expect(screen.getByText('LEAD')).toBeTruthy()
    expect(screen.getAllByText('—')).toHaveLength(2)
  })

  it('renders loading, empty, and error states', () => {
    render(<CustomerListLoading />)
    expect(screen.getByRole('status').textContent).toContain('Loading customers')

    cleanup()
    render(<CustomerListEmpty />)
    expect(screen.getByText('No customers match this view.')).toBeTruthy()

    cleanup()
    const onRetry = vi.fn()
    render(<CustomerListError message="Unable to load customers." onRetry={onRetry} />)
    expect(screen.getByRole('alert').textContent).toContain('Unable to load customers.')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('disables pagination controls at the first and last pages', () => {
    const onPageChange = vi.fn()
    const { rerender } = render(
      <Pagination page={1} totalPages={3} totalElements={31} onPageChange={onPageChange} />,
    )

    expect(screen.getByText('31 customers total')).toBeTruthy()
    expect(screen.getByText('Page 1 of 3')).toBeTruthy()
    const previous = screen.getByRole('button', { name: 'Previous' }) as HTMLButtonElement
    const next = screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement
    expect(previous.disabled).toBe(true)
    expect(next.disabled).toBe(false)

    fireEvent.click(next)
    expect(onPageChange).toHaveBeenLastCalledWith(2)

    rerender(
      <Pagination page={3} totalPages={3} totalElements={1} onPageChange={onPageChange} />,
    )
    expect(screen.getByText('Page 3 of 3')).toBeTruthy()
    expect(screen.getByText('1 customer total')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Previous' }) as HTMLButtonElement).disabled).toBe(
      false,
    )
    expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(
      true,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Previous' }))
    expect(onPageChange).toHaveBeenLastCalledWith(2)
  })

  it('submits trimmed search terms and reports status filter changes', () => {
    const onSearch = vi.fn()
    const onStatusChange = vi.fn()
    render(
      <CustomerFilterForm
        q=""
        status=""
        onSearch={onSearch}
        onStatusChange={onStatusChange}
      />,
    )

    const search = screen.getByLabelText('Search customers') as HTMLInputElement
    fireEvent.change(search, { target: { value: '  ada  ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    expect(onSearch).toHaveBeenLastCalledWith('ada')

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'ACTIVE' } })
    expect(onStatusChange).toHaveBeenLastCalledWith('ACTIVE')

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: '' } })
    expect(onStatusChange).toHaveBeenLastCalledWith('')
  })

  it('offers a clear action when a search term is active', () => {
    const onSearch = vi.fn()
    render(
      <CustomerFilterForm q="ada" status="LEAD" onSearch={onSearch} onStatusChange={vi.fn()} />,
    )

    expect((screen.getByLabelText('Search customers') as HTMLInputElement).value).toBe('ada')
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))

    expect(onSearch).toHaveBeenLastCalledWith('')
    expect((screen.getByLabelText('Search customers') as HTMLInputElement).value).toBe('')
  })
})
