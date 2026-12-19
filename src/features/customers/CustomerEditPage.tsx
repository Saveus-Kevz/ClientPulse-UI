import { Link, useNavigate, useParams } from 'react-router-dom'
import { updateCustomer, type CustomerInput } from '../../lib/api/customers'
import {
  CustomerDetailError,
  CustomerDetailLoading,
  CustomerNotFound,
} from './CustomerDetailStates'
import { CustomerForm } from './CustomerForm'
import { cardClass, secondaryButtonClass } from './customer-ui'
import { useCustomer } from './hooks'
import { customerValuesFromRecord } from './validators'

export function CustomerEditPage() {
  const { id } = useParams<{ id: string }>()
  const { data: customer, loading, error, notFound, reload } = useCustomer(id)
  const navigate = useNavigate()

  async function handleSubmit(input: CustomerInput) {
    if (!customer) return
    const updated = await updateCustomer(customer.id, input)
    navigate(`/customers/${updated.id}`)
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
    <section aria-labelledby="edit-customer-heading" className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium text-primary">Customers</p>
          <h1
            id="edit-customer-heading"
            className="mt-1 font-heading break-words text-2xl font-semibold text-neutral-900"
          >
            Edit customer
          </h1>
          <p className="mt-1 truncate text-sm text-neutral-600">{customer.name}</p>
        </div>
        <Link to={`/customers/${customer.id}`} className={secondaryButtonClass}>
          Back to customer
        </Link>
      </div>

      <div className={`${cardClass} p-6`}>
        <CustomerForm
          key={customer.id}
          initialValues={customerValuesFromRecord(customer)}
          submitLabel="Save changes"
          pendingLabel="Saving…"
          onSubmit={handleSubmit}
        />
      </div>
    </section>
  )
}
