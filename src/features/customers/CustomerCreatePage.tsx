import { Link, useNavigate } from 'react-router-dom'
import { createCustomer, type CustomerInput } from '../../lib/api/customers'
import { CustomerForm } from './CustomerForm'
import { cardClass, secondaryButtonClass } from './customer-ui'

export function CustomerCreatePage() {
  const navigate = useNavigate()

  async function handleSubmit(input: CustomerInput) {
    const created = await createCustomer(input)
    navigate(`/customers/${created.id}`)
  }

  return (
    <section aria-labelledby="create-customer-heading" className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Customers</p>
          <h1
            id="create-customer-heading"
            className="mt-1 font-heading text-2xl font-semibold text-neutral-900"
          >
            New customer
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Add a customer to your book.
          </p>
        </div>
        <Link to="/customers" className={secondaryButtonClass}>
          Back to customers
        </Link>
      </div>

      <div className={`${cardClass} p-6`}>
        <CustomerForm
          submitLabel="Create customer"
          pendingLabel="Creating…"
          onSubmit={handleSubmit}
        />
      </div>
    </section>
  )
}
