import { describe, expect, it } from 'vitest'
import type { CustomerStatus } from '../../lib/api/customers'
import {
  CUSTOMER_EMAIL_MAX_LENGTH,
  CUSTOMER_NAME_MAX_LENGTH,
  CUSTOMER_NOTES_MAX_LENGTH,
  CUSTOMER_PHONE_MAX_LENGTH,
  emptyCustomerErrors,
  normalizeCustomerValues,
  validateCustomer,
  type CustomerFormValues,
} from './validators'

const validValues: CustomerFormValues = {
  name: '  Ada Lovelace  ',
  email: '  ada@example.com  ',
  phone: '  +44 20 7946 0958  ',
  status: 'ACTIVE',
  notes: '  Priority account  ',
}

const validWithoutOptional: CustomerFormValues = {
  name: 'Ada Lovelace',
  email: '',
  phone: '',
  status: 'LEAD',
  notes: '',
}

describe('customer validators', () => {
  it('accepts valid values and normalizes trimming and blank optional fields', () => {
    expect(validateCustomer(validValues)).toEqual(emptyCustomerErrors)
    expect(normalizeCustomerValues(validValues)).toEqual({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      phone: '+44 20 7946 0958',
      status: 'ACTIVE',
      notes: 'Priority account',
    })

    expect(validateCustomer(validWithoutOptional)).toEqual(emptyCustomerErrors)
    expect(
      normalizeCustomerValues({ ...validWithoutOptional, email: '   ', phone: '  ', notes: '  ' }),
    ).toEqual({
      name: 'Ada Lovelace',
      email: null,
      phone: null,
      status: 'LEAD',
      notes: null,
    })
  })

  it('validates name is required and capped at the backend limit', () => {
    expect(validateCustomer({ ...validWithoutOptional, name: '   ' }).name).toBe(
      'Name is required.',
    )
    expect(validateCustomer({ ...validWithoutOptional, name: 'A'.repeat(CUSTOMER_NAME_MAX_LENGTH) }).name).toBe('')
    expect(
      validateCustomer({ ...validWithoutOptional, name: 'A'.repeat(CUSTOMER_NAME_MAX_LENGTH + 1) }).name,
    ).toBe('Name must be at most 120 characters.')
  })

  it('validates optional email format and length', () => {
    expect(validateCustomer({ ...validWithoutOptional, email: 'not-an-email' }).email).toBe(
      'Enter a valid email address.',
    )
    expect(validateCustomer({ ...validWithoutOptional, email: 'ada@example' }).email).toBe(
      'Enter a valid email address.',
    )
    expect(validateCustomer({ ...validWithoutOptional, email: 'ada lovelace@example.com' }).email).toBe(
      'Enter a valid email address.',
    )
    expect(
      validateCustomer({
        ...validWithoutOptional,
        email: `${'a'.repeat(CUSTOMER_EMAIL_MAX_LENGTH - 12)}@example.com`,
      }).email,
    ).toBe('')
    expect(
      validateCustomer({
        ...validWithoutOptional,
        email: `${'a'.repeat(CUSTOMER_EMAIL_MAX_LENGTH)}@example.com`,
      }).email,
    ).toBe('Email must be at most 255 characters.')
  })

  it('validates optional phone format and length', () => {
    expect(validateCustomer({ ...validWithoutOptional, phone: '1234567' }).phone).toBe('')
    expect(
      validateCustomer({ ...validWithoutOptional, phone: '+1 (555) 123-4567' }).phone,
    ).toBe('')
    expect(validateCustomer({ ...validWithoutOptional, phone: '12345' }).phone).toMatch(
      /valid phone number/,
    )
    expect(validateCustomer({ ...validWithoutOptional, phone: '1234567abc' }).phone).toMatch(
      /valid phone number/,
    )
    expect(validateCustomer({ ...validWithoutOptional, phone: '1+234567' }).phone).toMatch(
      /valid phone number/,
    )
    expect(
      validateCustomer({
        ...validWithoutOptional,
        phone: '1'.repeat(CUSTOMER_PHONE_MAX_LENGTH + 1),
      }).phone,
    ).toBe('Phone must be at most 30 characters.')
  })

  it('validates status is a known lifecycle value', () => {
    for (const status of ['LEAD', 'ACTIVE', 'INACTIVE'] as const) {
      expect(validateCustomer({ ...validWithoutOptional, status }).status).toBe('')
    }
    expect(
      validateCustomer({
        ...validWithoutOptional,
        status: 'ARCHIVED' as CustomerStatus,
      }).status,
    ).toBe('Select a valid status.')
  })

  it('validates notes length against the backend limit', () => {
    expect(
      validateCustomer({ ...validWithoutOptional, notes: 'n'.repeat(CUSTOMER_NOTES_MAX_LENGTH) }).notes,
    ).toBe('')
    expect(
      validateCustomer({
        ...validWithoutOptional,
        notes: 'n'.repeat(CUSTOMER_NOTES_MAX_LENGTH + 1),
      }).notes,
    ).toBe('Notes must be at most 2000 characters.')
  })
})
