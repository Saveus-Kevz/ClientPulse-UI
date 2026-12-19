import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import type { CustomerInput } from '../../lib/api/customers'
import { ApiError } from '../../lib/api/errors'
import {
  emptyCustomerErrors,
  initialCustomerValues,
  normalizeCustomerValues,
  validateCustomer,
  type CustomerField,
  type CustomerFieldErrors,
  type CustomerFormValues,
} from './validators'
import {
  fieldErrorClass,
  inputClass,
  labelClass,
  primaryButtonClass,
} from './customer-ui'

const FIELD_ORDER: readonly CustomerField[] = ['name', 'email', 'phone', 'status', 'notes']
const FIELD_ERROR_KEYS: readonly string[] = FIELD_ORDER

export interface CustomerFormProps {
  initialValues?: CustomerFormValues
  submitLabel?: string
  pendingLabel?: string
  onSubmit: (input: CustomerInput) => Promise<void>
}

export function CustomerForm({
  initialValues = initialCustomerValues,
  submitLabel = 'Save customer',
  pendingLabel = 'Saving…',
  onSubmit,
}: CustomerFormProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const [values, setValues] = useState<CustomerFormValues>(initialValues)
  const [errors, setErrors] = useState<CustomerFieldErrors>(emptyCustomerErrors)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) {
    const field = event.target.name as CustomerField
    const next = { ...values, [field]: event.target.value } as CustomerFormValues
    setValues(next)
    setErrors(validateCustomer(next))
    setFormError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validateCustomer(values)
    setErrors(nextErrors)
    const firstInvalid = FIELD_ORDER.find((field) => nextErrors[field] !== '')
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }

    setSubmitting(true)
    setFormError(null)
    try {
      await onSubmit(normalizeCustomerValues(values))
    } catch (caught) {
      if (caught instanceof ApiError) {
        const nextFieldErrors: CustomerFieldErrors = { ...emptyCustomerErrors }
        let hasFieldError = false
        const unknownDetails: string[] = []
        for (const [field, message] of Object.entries(caught.details ?? {})) {
          if (FIELD_ERROR_KEYS.includes(field)) {
            nextFieldErrors[field as CustomerField] = message
            hasFieldError = true
          } else {
            unknownDetails.push(message)
          }
        }
        setErrors(nextFieldErrors)
        if (hasFieldError && unknownDetails.length === 0) {
          setFormError(null)
        } else {
          setFormError(caught.message)
        }
      } else {
        setFormError('Unable to save customer. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form ref={formRef} className="space-y-4" onSubmit={handleSubmit} noValidate>
      {formError !== null && (
        <p
          role="alert"
          className="rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-sm text-error"
        >
          {formError}
        </p>
      )}

      <div>
        <label htmlFor="customer-name" className={labelClass}>
          Name
        </label>
        <input
          id="customer-name"
          name="name"
          type="text"
          value={values.name}
          onChange={handleChange}
          className={`mt-1 ${inputClass}`}
          aria-invalid={errors.name !== ''}
          aria-describedby={errors.name !== '' ? 'customer-name-error' : undefined}
          placeholder="Ada Lovelace"
        />
        {errors.name !== '' && (
          <p id="customer-name-error" className={fieldErrorClass}>
            {errors.name}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="customer-email" className={labelClass}>
            Email
          </label>
          <input
            id="customer-email"
            name="email"
            type="email"
            value={values.email}
            onChange={handleChange}
            className={`mt-1 ${inputClass}`}
            aria-invalid={errors.email !== ''}
            aria-describedby={errors.email !== '' ? 'customer-email-error' : undefined}
            placeholder="ada@example.com"
          />
          {errors.email !== '' && (
            <p id="customer-email-error" className={fieldErrorClass}>
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="customer-phone" className={labelClass}>
            Phone
          </label>
          <input
            id="customer-phone"
            name="phone"
            type="tel"
            value={values.phone}
            onChange={handleChange}
            className={`mt-1 ${inputClass}`}
            aria-invalid={errors.phone !== ''}
            aria-describedby={errors.phone !== '' ? 'customer-phone-error' : undefined}
            placeholder="+44 20 7946 0958"
          />
          {errors.phone !== '' && (
            <p id="customer-phone-error" className={fieldErrorClass}>
              {errors.phone}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="customer-form-status" className={labelClass}>
          Status
        </label>
        <select
          id="customer-form-status"
          name="status"
          value={values.status}
          onChange={handleChange}
          className={`mt-1 ${inputClass}`}
          aria-invalid={errors.status !== ''}
          aria-describedby={errors.status !== '' ? 'customer-form-status-error' : undefined}
        >
          <option value="LEAD">Lead</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
        {errors.status !== '' && (
          <p id="customer-form-status-error" className={fieldErrorClass}>
            {errors.status}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="customer-notes" className={labelClass}>
          Notes
        </label>
        <textarea
          id="customer-notes"
          name="notes"
          rows={4}
          value={values.notes}
          onChange={handleChange}
          className={`mt-1 ${inputClass}`}
          aria-invalid={errors.notes !== ''}
          aria-describedby={errors.notes !== '' ? 'customer-notes-error' : undefined}
        />
        {errors.notes !== '' && (
          <p id="customer-notes-error" className={fieldErrorClass}>
            {errors.notes}
          </p>
        )}
      </div>

      <button type="submit" className={primaryButtonClass} disabled={submitting}>
        {submitting ? pendingLabel : submitLabel}
      </button>
    </form>
  )
}
