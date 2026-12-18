import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
  window.history.pushState({}, '', '/')
})

describe('App', () => {
  it('renders the login screen for an unauthenticated visitor at the root route', async () => {
    window.history.pushState({}, '', '/')

    render(<App />)

    expect(
      await screen.findByRole('heading', { name: 'Sign in to ClientPulse' }),
    ).toBeTruthy()
  })
})
