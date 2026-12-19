import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { deleteCustomer } from '../../lib/api/customers'
import { ApiError } from '../../lib/api/errors'
import { useAuth } from '../auth/useAuth'
import {
  CustomerDetailError,
  CustomerDetailLoading,
  CustomerNotFound,
} from './CustomerDetailStates'
import {
  cardClass,
  dangerButtonClass,
  primaryButtonClass,
  secondaryButtonClass,
} from './customer-ui'
import { displayOptional, formatTimestamp } from './format'
import { useCustomer } from './hooks'
import { StatusBadge } from './StatusBadge'

function DetailField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-neutral-500">{label}</dt>
      <dd className="mt-1 text-sm text-neutral-900">{children}</dd>
    </div>
  )
}

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: customer, loading, error, notFound, reload } = useCustomer(id)
  const { user } = useAuth()
  const navigate = useNavigate()
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const isAdmin = user?.role === 'ADMIN'

  async function handleDelete() {
    if (!customer) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteCustomer(customer.id)
      navigate('/customers')
    } catch (caught) {
      setDeleteError(
        caught instanceof ApiError
          ? caught.message
          : 'Unable to delete this customer. Please try again.',
      )
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return <CustomerDetailLoading />
  }

  if (notFound) {
    return <CustomerNotFound />
  }

  if (error) {
    return <CustomerDetailError message={error.message} onRetry={reload} />
  }

  if (!customer) {
    return null
  }

  return (
    <section aria-labelledby="customer-detail-heading" className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium text-primary">Customer details</p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1
              id="customer-detail-heading"
              className="font-heading break-words text-2xl font-semibold text-neutral-900"
            >
              {customer.name}
            </h1>
            <StatusBadge status={customer.status} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/customers" className={secondaryButtonClass}>
            Back to customers
          </Link>
          <Link to={`/customers/${customer.id}/edit`} className={primaryButtonClass}>
            Edit customer
          </Link>
        </div>
      </div>

      <div className={`${cardClass} p-6`}>
        <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
          <DetailField label="Email">{displayOptional(customer.email)}</DetailField>
          <DetailField label="Phone">{displayOptional(customer.phone)}</DetailField>
          <div className="sm:col-span-2">
            <DetailField label="Notes">
              <span className="whitespace-pre-wrap">{displayOptional(customer.notes)}</span>
            </DetailField>
          </div>
          <DetailField label="Created">
            <time dateTime={customer.createdAt}>{formatTimestamp(customer.createdAt)}</time>
          </DetailField>
          <DetailField label="Updated">
            <time dateTime={customer.updatedAt}>{formatTimestamp(customer.updatedAt)}</time>
          </DetailField>
        </dl>
      </div>

      {isAdmin && (
        <div className={`${cardClass} p-6`}>
          <h2 className="font-heading text-lg font-semibold text-neutral-900">Danger zone</h2>
          <p className="mt-1 text-sm text-neutral-600">
            Deleting a customer is permanent and cannot be undone.
          </p>

          <div className="mt-4">
            {!confirmingDelete ? (
              <button
                type="button"
                className={dangerButtonClass}
                onClick={() => {
                  setDeleteError(null)
                  setConfirmingDelete(true)
                }}
              >
                Delete customer
              </button>
            ) : (
              <div
                role="alertdialog"
                aria-labelledby="delete-customer-heading"
                aria-describedby="delete-customer-description"
                aria-busy={deleting}
                className="rounded-lg border border-error/30 bg-error/5 p-4"
              >
                <h3
                  id="delete-customer-heading"
                  className="font-heading text-base font-semibold text-neutral-900"
                >
                  Delete customer?
                </h3>
                <p id="delete-customer-description" className="mt-1 text-sm text-neutral-700">
                  This permanently deletes {customer.name}. This action cannot be undone.
                </p>
                {deleteError !== null && (
                  <p
                    role="alert"
                    className="mt-3 rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-sm text-error"
                  >
                    {deleteError}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className={secondaryButtonClass}
                    disabled={deleting}
                    onClick={() => {
                      setConfirmingDelete(false)
                      setDeleteError(null)
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className={dangerButtonClass}
                    disabled={deleting}
                    onClick={() => void handleDelete()}
                  >
                    {deleting ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
