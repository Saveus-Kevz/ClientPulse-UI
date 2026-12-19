import type { CustomerStatus } from '../../lib/api/customers'

const badgeClassByStatus: Record<CustomerStatus, string> = {
  ACTIVE: 'border-success/20 bg-success/10 text-success',
  LEAD: 'border-warning/20 bg-warning/10 text-warning',
  INACTIVE: 'border-neutral-200 bg-neutral-100 text-neutral-600',
}

export function StatusBadge({ status }: { status: CustomerStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${badgeClassByStatus[status]}`}
    >
      {status}
    </span>
  )
}
