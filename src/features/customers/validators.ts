import type { CustomerInput, CustomerStatus } from '../../lib/api/customers'

export const CUSTOMER_NAME_MAX_LENGTH = 120
export const CUSTOMER_EMAIL_MAX_LENGTH = 255
export const CUSTOMER_PHONE_MAX_LENGTH = 30
export const CUSTOMER_NOTES_MAX_LENGTH = 2000
export const CUSTOMER_STATUSES: readonly CustomerStatus[] = ['LEAD', 'ACTIVE', 'INACTIVE']

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^\+?[0-9().\-\s]{7,30}$/

export interface CustomerFormValues {
  name: string
  email: string
  phone: string
  status: CustomerStatus
  notes: string
}

export type CustomerField = keyof CustomerFormValues
export type CustomerFieldErrors = Record<CustomerField, string>

export const initialCustomerValues: CustomerFormValues = {
  name: '',
  email: '',
  phone: '',
  status: 'LEAD',
  notes: '',
}

export const emptyCustomerErrors: CustomerFieldErrors = {
  name: '',
  email: '',
  phone: '',
  status: '',
  notes: '',
}

export function customerValuesFromRecord(record: {
  name: string
  email: string | null
  phone: string | null
  status: CustomerStatus
  notes: string | null
}): CustomerFormValues {
  return {
    name: record.name,
    email: record.email ?? '',
    phone: record.phone ?? '',
    status: record.status,
    notes: record.notes ?? '',
  }
}

export function validateCustomer(values: CustomerFormValues): CustomerFieldErrors {
  const errors: CustomerFieldErrors = { ...emptyCustomerErrors }

  const name = values.name.trim()
  if (name === '') {
    errors.name = 'Name is required.'
  } else if (name.length > CUSTOMER_NAME_MAX_LENGTH) {
    errors.name = `Name must be at most ${CUSTOMER_NAME_MAX_LENGTH} characters.`
  }

  const email = values.email.trim()
  if (email !== '') {
    if (email.length > CUSTOMER_EMAIL_MAX_LENGTH) {
      errors.email = `Email must be at most ${CUSTOMER_EMAIL_MAX_LENGTH} characters.`
    } else if (!EMAIL_PATTERN.test(email)) {
      errors.email = 'Enter a valid email address.'
    }
  }

  const phone = values.phone.trim()
  if (phone !== '') {
    if (phone.length > CUSTOMER_PHONE_MAX_LENGTH) {
      errors.phone = `Phone must be at most ${CUSTOMER_PHONE_MAX_LENGTH} characters.`
    } else if (!PHONE_PATTERN.test(phone)) {
      errors.phone =
        'Enter a valid phone number (7–30 digits, spaces, +, -, parentheses, or dots).'
    }
  }

  if (!CUSTOMER_STATUSES.includes(values.status)) {
    errors.status = 'Select a valid status.'
  }

  if (values.notes.trim().length > CUSTOMER_NOTES_MAX_LENGTH) {
    errors.notes = `Notes must be at most ${CUSTOMER_NOTES_MAX_LENGTH} characters.`
  }

  return errors
}

function trimToNull(value: string): string | null {
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

export function normalizeCustomerValues(values: CustomerFormValues): CustomerInput {
  return {
    name: values.name.trim(),
    email: trimToNull(values.email),
    phone: trimToNull(values.phone),
    status: values.status,
    notes: trimToNull(values.notes),
  }
}
