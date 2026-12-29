import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { RootLayout } from '@/components/layout/RootLayout'
import { RouteError } from '@/components/layout/RouteError'
import { ROUTES } from '@/config/constants'

// Every screen loads on demand, so a carrier opening the form never downloads the panel.
const router = createBrowserRouter([
  {
    Component: RootLayout,
    ErrorBoundary: RouteError,
    // The splash in index.html already covers the first load.
    HydrateFallback: () => null,
    children: [
      {
        path: '/',
        lazy: async () => ({ Component: (await import('@/components/layout/PublicLayout')).PublicLayout }),
        children: [
          {
            index: true,
            lazy: async () => ({ Component: (await import('@/pages/public/HomePage')).HomePage }),
          },
        ],
      },
      {
        path: '/form/:uniqueLink',
        lazy: async () => ({ Component: (await import('@/pages/formulario/DocumentFormPage')).DocumentFormPage }),
      },
      {
        path: '/form/:uniqueLink/expired',
        lazy: async () => ({
          Component: (await import('@/pages/formulario/ExpiredDocumentsFormPage')).ExpiredDocumentsFormPage,
        }),
      },
      {
        path: '/login',
        lazy: async () => ({ Component: (await import('@/pages/auth/LoginPage')).LoginPage }),
      },
      {
        path: '/admin',
        lazy: async () => ({ Component: (await import('@/components/layout/AdminLayout')).AdminLayout }),
        children: [
          {
            index: true,
            lazy: async () => ({ Component: (await import('@/pages/admin/DashboardPage')).DashboardPage }),
          },
          {
            path: 'transportistas',
            lazy: async () => ({
              Component: (await import('@/pages/admin/TransportistasListPage')).TransportistasListPage,
            }),
          },
          {
            path: 'transportistas/new',
            lazy: async () => ({
              Component: (await import('@/pages/admin/TransportistaNuevoPage')).TransportistaNuevoPage,
            }),
          },
          {
            path: 'transportistas/:id',
            lazy: async () => ({
              Component: (await import('@/pages/admin/TransportistaDetallePage')).TransportistaDetallePage,
            }),
          },
          {
            path: 'expirations',
            lazy: async () => ({ Component: (await import('@/pages/admin/ExpirationsPage')).ExpirationsPage }),
          },
          {
            path: 'calendar',
            // The calendar is now a view of the expirations; old links keep working.
            element: <Navigate to={`${ROUTES.ADMIN_EXPIRATIONS}?view=calendar`} replace />,
          },
          {
            path: 'settings',
            lazy: async () => ({ Component: (await import('@/pages/admin/SettingsPage')).SettingsPage }),
          },
        ],
      },
    ],
  },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
