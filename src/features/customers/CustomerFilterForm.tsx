import { useState, type FormEvent } from 'react'
import type { CustomerStatus } from '../../lib/api/customers'
import {
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from './customer-ui'

export type StatusFilter = CustomerStatus | ''

export interface CustomerFilterFormProps {
  q: string
  status: StatusFilter
  onSearch: (q: string) => void
  onStatusChange: (status: StatusFilter) => void
}

export function CustomerFilterForm({
  q,
  status,
  onSearch,
  onStatusChange,
}: CustomerFilterFormProps) {
  const [term, setTerm] = useState(q)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = term.trim()
    setTerm(trimmed)
    onSearch(trimmed)
  }

  return (
    <form
      className="flex flex-col gap-3 border-b border-neutral-200 p-4 sm:flex-row sm:items-end"
      onSubmit={handleSubmit}
      role="search"
    >
      <div className="flex-1">
        <label htmlFor="customer-search" className={labelClass}>
          Search customers
        </label>
        <input
          id="customer-search"
          name="q"
          type="search"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          className={`mt-1 ${inputClass}`}
          placeholder="Search by name, email, or phone"
        />
      </div>
      <div className="sm:w-44">
        <label htmlFor="customer-status" className={labelClass}>
          Status
        </label>
        <select
          id="customer-status"
          name="status"
          value={status}
          onChange={(event) => onStatusChange(event.target.value as StatusFilter)}
          className={`mt-1 ${inputClass}`}
        >
          <option value="">All statuses</option>
          <option value="LEAD">Lead</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>
      <div className="flex items-center gap-2">
        <button type="submit" className={primaryButtonClass}>
          Search
        </button>
        {q !== '' && (
          <button
            type="button"
            className={secondaryButtonClass}
            onClick={() => {
              setTerm('')
              onSearch('')
            }}
          >
            Clear
          </button>
        )}
      </div>
    </form>
  )
}
