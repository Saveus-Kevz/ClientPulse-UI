import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CustomerInput } from '../../lib/api/customers'
import { ApiError } from '../../lib/api/errors'
import { CustomerForm } from './CustomerForm'

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

afterEach(() => {
  cleanup()
})

describe('CustomerForm', () => {
  it('blocks invalid submissions and shows inline validation errors', () => {
    const onSubmit = vi.fn(async (_input: CustomerInput) => undefined)
    render(<CustomerForm onSubmit={onSubmit} />)

    fireEvent.click(screen.getByRole('button', { name: 'Save customer' }))

    expect(screen.getByText('Name is required.')).toBeTruthy()
    expect(onSubmit).not.toHaveBeenCalled()

    fill('Name', 'Ada Lovelace')
    fill('Email', 'not-an-email')
    fill('Phone', 'abc')
    fireEvent.click(screen.getByRole('button', { name: 'Save customer' }))

    expect(screen.getByText('Enter a valid email address.')).toBeTruthy()
    expect(screen.getByText(/Enter a valid phone number/)).toBeTruthy()
    expect((screen.getByLabelText('Email') as HTMLInputElement).getAttribute('aria-invalid')).toBe(
      'true',
    )
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('submits normalized values and trims blank optional fields to null', async () => {
    const onSubmit = vi.fn(async (_input: CustomerInput) => undefined)
    render(<CustomerForm onSubmit={onSubmit} />)

    fill('Name', '  Ada Lovelace  ')
    fill('Email', '  ada@example.com  ')
    fill('Phone', '  +44 20 7946 0958  ')
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'ACTIVE' } })
    fill('Notes', '  Priority account  ')

    fireEvent.click(screen.getByRole('button', { name: 'Save customer' }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        phone: '+44 20 7946 0958',
        status: 'ACTIVE',
        notes: 'Priority account',
      })
    })

    cleanup()
    const secondSubmit = vi.fn(async (_input: CustomerInput) => undefined)
    render(<CustomerForm onSubmit={secondSubmit} />)
    fill('Name', 'Grace Hopper')
    fireEvent.click(screen.getByRole('button', { name: 'Save customer' }))

    await waitFor(() => {
      expect(secondSubmit).toHaveBeenCalledWith({
        name: 'Grace Hopper',
        email: null,
        phone: null,
        status: 'LEAD',
        notes: null,
      })
    })
  })

  it('disables the submit button while a save is pending', async () => {
    let resolveSave!: () => void
    const pending = new Promise<void>((resolve) => {
      resolveSave = resolve
    })
    const onSubmit = vi.fn(async (_input: CustomerInput) => {
      await pending
    })
    render(<CustomerForm onSubmit={onSubmit} />)
    fill('Name', 'Ada Lovelace')
    fireEvent.click(screen.getByRole('button', { name: 'Save customer' }))

    const pendingButton = screen.getByRole('button', { name: 'Saving…' }) as HTMLButtonElement
    expect(pendingButton.disabled).toBe(true)
    expect(onSubmit).toHaveBeenCalledTimes(1)

    resolveSave()
    await waitFor(() =>
      expect((screen.getByRole('button', { name: 'Save customer' }) as HTMLButtonElement).disabled).toBe(
        false,
      ),
    )
  })

  it('maps backend field details to inline errors and preserves the typed values', async () => {
    const onSubmit = vi.fn(async (_input: CustomerInput) => {
      throw new ApiError({
        status: 400,
        message: 'Validation failed',
        details: {
          email: 'Email is not available.',
          name: 'Name is already in use.',
        },
      })
    })
    render(<CustomerForm onSubmit={onSubmit} />)

    fill('Name', 'Ada Lovelace')
    fill('Email', 'ada@example.com')
    fireEvent.click(screen.getByRole('button', { name: 'Save customer' }))

    expect(await screen.findByText('Email is not available.')).toBeTruthy()
    expect(screen.getByText('Name is already in use.')).toBeTruthy()
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Ada Lovelace')
    expect((screen.getByLabelText('Email') as HTMLInputElement).value).toBe('ada@example.com')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('shows a form-level error for backend rejections without field details and keeps values', async () => {
    const onSubmit = vi.fn(async (_input: CustomerInput) => {
      throw new ApiError({
        status: 409,
        message: 'A customer with this email already exists.',
      })
    })
    render(<CustomerForm onSubmit={onSubmit} />)

    fill('Name', 'Ada Lovelace')
    fill('Email', 'ada@example.com')
    fill('Notes', 'Keep me')
    fireEvent.click(screen.getByRole('button', { name: 'Save customer' }))

    expect((await screen.findByRole('alert')).textContent).toBe(
      'A customer with this email already exists.',
    )
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Ada Lovelace')
    expect((screen.getByLabelText('Email') as HTMLInputElement).value).toBe('ada@example.com')
    expect((screen.getByLabelText('Notes') as HTMLTextAreaElement).value).toBe('Keep me')
  })
})
