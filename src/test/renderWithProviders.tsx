import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import {
  createMemoryRouter,
  MemoryRouter,
  RouterProvider,
  type RouteObject,
} from 'react-router-dom'
import { AuthProvider } from '../features/auth/AuthProvider'

export interface RenderOptions {
  initialEntries?: string[]
}

/**
 * Renders arbitrary UI inside the real AuthProvider and a MemoryRouter. Use
 * `renderRoutes` when the test needs the real route tree with data-router
 * navigation.
 */
export function renderWithProviders(ui: ReactElement, options: RenderOptions = {}) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={options.initialEntries ?? ['/']}>{ui}</MemoryRouter>
    </AuthProvider>,
  )
}

/** Renders a route configuration in a memory data router wrapped by AuthProvider. */
export function renderRoutes(routes: RouteObject[], options: RenderOptions = {}) {
  const router = createMemoryRouter(routes, {
    initialEntries: options.initialEntries ?? ['/'],
  })
  const result = render(
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>,
  )
  return { ...result, router }
}
