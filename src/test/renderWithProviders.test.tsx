import { cleanup, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Route, Routes } from 'react-router-dom'
import { useAuth } from '../features/auth/useAuth'
import { jsonResponse, stubFetch } from './fetchStub'
import { renderWithProviders } from './renderWithProviders'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
})

function Placeholder() {
  const { status } = useAuth()
  return <p>status: {status}</p>
}

describe('test helpers', () => {
  it('renders UI inside the auth provider and a memory router', () => {
    const fetchMock = stubFetch(() => jsonResponse({}))

    renderWithProviders(
      <Routes>
        <Route path="/" element={<Placeholder />} />
      </Routes>,
    )

    expect(screen.getByText('status: unauthenticated')).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
