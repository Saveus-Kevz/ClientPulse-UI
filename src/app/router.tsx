import { createBrowserRouter, type RouteObject } from 'react-router-dom'
import { LoginPage } from '../features/auth/LoginPage'
import { RegisterPage } from '../features/auth/RegisterPage'
import { AppLayout } from './AppLayout'
import { HomePage } from './HomePage'
import { NotFound } from './NotFound'
import { ProtectedLayout } from './ProtectedLayout'
import { RouteError } from './RouteError'

export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      {
        errorElement: <RouteError />,
        children: [
          {
            element: <ProtectedLayout />,
            children: [{ index: true, element: <HomePage /> }],
          },
          { path: 'login', element: <LoginPage /> },
          { path: 'register', element: <RegisterPage /> },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
]

export const router = createBrowserRouter(routes)
