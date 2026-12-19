import { Link, useSearchParams } from 'react-router-dom'
import type { CustomerStatus } from '../../lib/api/customers'
import { CustomerFilterForm, type StatusFilter } from './CustomerFilterForm'
import { CustomerListEmpty, CustomerListError, CustomerListLoading } from './CustomerListStates'
import { CustomerTable } from './CustomerTable'
import { cardClass, primaryButtonClass } from './customer-ui'
import { useCustomers } from './hooks'
import { Pagination } from './Pagination'

export const CUSTOMER_PAGE_SIZE = 15

const VALID_STATUSES: readonly CustomerStatus[] = ['LEAD', 'ACTIVE', 'INACTIVE']

function parseStatus(raw: string | null): StatusFilter {
  return raw !== null && VALID_STATUSES.includes(raw as CustomerStatus)
    ? (raw as CustomerStatus)
    : ''
}

function parsePage(raw: string | null): number {
  if (raw === null || !/^\d+$/.test(raw)) return 1
  const parsed = Number(raw)
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : 1
}

export function CustomerListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q')?.trim() ?? ''
  const status = parseStatus(searchParams.get('status'))
  const page = parsePage(searchParams.get('page'))

  const { data, loading, error, reload } = useCustomers({
    q: q === '' ? undefined : q,
    status: status === '' ? undefined : status,
    page: page - 1,
    size: CUSTOMER_PAGE_SIZE,
  })

  function handleSearch(nextQ: string) {
    const next = new URLSearchParams(searchParams)
    const trimmed = nextQ.trim()
    if (trimmed === '') next.delete('q')
    else next.set('q', trimmed)
    next.delete('page')
    setSearchParams(next)
  }

  function handleStatusChange(nextStatus: StatusFilter) {
    const next = new URLSearchParams(searchParams)
    if (nextStatus === '') next.delete('status')
    else next.set('status', nextStatus)
    next.delete('page')
    setSearchParams(next)
  }

  function handlePageChange(nextPage: number) {
    const next = new URLSearchParams(searchParams)
    if (nextPage <= 1) next.delete('page')
    else next.set('page', String(nextPage))
    setSearchParams(next)
  }

  return (
    <section aria-labelledby="customers-heading" className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 id="customers-heading" className="font-heading text-2xl font-semibold text-neutral-900">
            Customers
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Browse, search, and manage your customer book.
          </p>
        </div>
        <Link to="/customers/new" className={primaryButtonClass}>
          New customer
        </Link>
      </div>

      <div className={`${cardClass} overflow-hidden`}>
        <CustomerFilterForm
          key={q}
          q={q}
          status={status}
          onSearch={handleSearch}
          onStatusChange={handleStatusChange}
        />
        {loading ? (
          <CustomerListLoading />
        ) : error ? (
          <CustomerListError message={error.message} onRetry={reload} />
        ) : data && data.content.length === 0 ? (
          <>
            <CustomerListEmpty />
            <Pagination
              page={page}
              totalPages={data.totalPages}
              totalElements={data.totalElements}
              onPageChange={handlePageChange}
            />
          </>
        ) : data ? (
          <>
            <CustomerTable customers={data.content} />
            <Pagination
              page={page}
              totalPages={data.totalPages}
              totalElements={data.totalElements}
              onPageChange={handlePageChange}
            />
          </>
        ) : null}
      </div>
    </section>
  )
}
