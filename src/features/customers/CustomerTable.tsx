import { Link } from 'react-router-dom'
import type { Customer } from '../../lib/api/customers'
import { linkClass } from './customer-ui'
import { displayOptional, formatTimestamp } from './format'
import { StatusBadge } from './StatusBadge'

export function CustomerTable({ customers }: { customers: Customer[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-neutral-200 text-left text-sm">
        <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wide text-neutral-500">
          <tr>
            <th scope="col" className="whitespace-nowrap px-4 py-3">
              Name
            </th>
            <th scope="col" className="whitespace-nowrap px-4 py-3">
              Email
            </th>
            <th scope="col" className="whitespace-nowrap px-4 py-3">
              Phone
            </th>
            <th scope="col" className="whitespace-nowrap px-4 py-3">
              Status
            </th>
            <th scope="col" className="whitespace-nowrap px-4 py-3">
              Last updated
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-200">
          {customers.map((customer) => (
            <tr key={customer.id} className="hover:bg-neutral-50">
              <td className="whitespace-nowrap px-4 py-3 font-medium text-neutral-900">
                <Link to={`/customers/${customer.id}`} className={linkClass}>
                  {customer.name}
                </Link>
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-neutral-700">
                {displayOptional(customer.email)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-neutral-700">
                {displayOptional(customer.phone)}
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                <StatusBadge status={customer.status} />
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-neutral-600">
                {formatTimestamp(customer.updatedAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
