import { describe, expect, it } from 'vitest'
import { validateLogin, validateRegistration } from './validators'

function emailOfLength(length: number): string {
  const suffix = '@example.com'
  return `${'a'.repeat(length - suffix.length)}${suffix}`
}

describe('auth validators', () => {
  it('accepts an email at the 255-character boundary and rejects 256', () => {
    expect(validateLogin({ email: emailOfLength(255), password: 'password1' }).email).toBe('')
    expect(validateLogin({ email: emailOfLength(256), password: 'password1' }).email).toMatch(
      /at most 255/i,
    )
  })

  it('rejects missing and malformed emails', () => {
    expect(validateLogin({ email: '   ', password: 'password1' }).email).toBe(
      'Email is required.',
    )
    expect(validateLogin({ email: 'not-an-email', password: 'password1' }).email).toBe(
      'Enter a valid email address.',
    )
    expect(validateLogin({ email: 'a@b', password: 'password1' }).email).toBe(
      'Enter a valid email address.',
    )
  })

  it('accepts passwords at the 8 and 72 boundaries and rejects values outside them', () => {
    expect(validateLogin({ email: 'ada@example.com', password: 'a'.repeat(8) }).password).toBe(
      '',
    )
    expect(validateLogin({ email: 'ada@example.com', password: 'a'.repeat(72) }).password).toBe(
      '',
    )
    expect(validateLogin({ email: 'ada@example.com', password: 'a'.repeat(7) }).password).toMatch(
      /at least 8/i,
    )
    expect(
      validateLogin({ email: 'ada@example.com', password: 'a'.repeat(73) }).password,
    ).toMatch(/at most 72/i)
  })

  it('requires registration confirmation to match the password', () => {
    const mismatch = validateRegistration({
      email: 'ada@example.com',
      password: 'password1',
      confirmPassword: 'different1',
    })
    expect(mismatch.confirmPassword).toBe('Passwords do not match.')

    const valid = validateRegistration({
      email: 'ada@example.com',
      password: 'password1',
      confirmPassword: 'password1',
    })
    expect(valid).toEqual({ email: '', password: '', confirmPassword: '' })
  })

  it('reports every invalid field at once', () => {
    expect(
      validateRegistration({ email: '', password: '', confirmPassword: '' }),
    ).toEqual({
      email: 'Email is required.',
      password: 'Password is required.',
      confirmPassword: 'Please confirm your password.',
    })
  })
})
