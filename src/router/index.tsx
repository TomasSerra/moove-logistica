import { createBrowserRouter, RouterProvider } from 'react-router-dom'

// Layouts
import { AdminLayout } from '@/components/layout/AdminLayout'
import { PublicLayout } from '@/components/layout/PublicLayout'

// Auth pages
import { LoginPage } from '@/pages/auth/LoginPage'

// Admin pages
import { DashboardPage } from '@/pages/admin/DashboardPage'
import { TransportistasListPage } from '@/pages/admin/TransportistasListPage'
import { TransportistaNuevoPage } from '@/pages/admin/TransportistaNuevoPage'
import { TransportistaDetallePage } from '@/pages/admin/TransportistaDetallePage'
import { ExpirationsPage } from '@/pages/admin/ExpirationsPage'
import { CalendarPage } from '@/pages/admin/CalendarPage'
import { SettingsPage } from '@/pages/admin/SettingsPage'

// Public pages
import { HomePage } from '@/pages/public/HomePage'
import { TransportistasPublicPage } from '@/pages/public/TransportistasPublicPage'
import { TransportistaPublicPage } from '@/pages/public/TransportistaPublicPage'

// Form pages
import { DocumentFormPage } from '@/pages/formulario/DocumentFormPage'
import { ExpiredDocumentsFormPage } from '@/pages/formulario/ExpiredDocumentsFormPage'

// Note: ExpirationsPage, CalendarPage, and SettingsPage are the English-named versions

const router = createBrowserRouter([
  // Public routes
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: 'transportistas',
        element: <TransportistasPublicPage />,
      },
      {
        path: 'transportistas/:id',
        element: <TransportistaPublicPage />,
      },
    ],
  },

  // Document form routes (no layout)
  {
    path: '/form/:uniqueLink',
    element: <DocumentFormPage />,
  },
  {
    path: '/form/:uniqueLink/expired',
    element: <ExpiredDocumentsFormPage />,
  },

  // Auth route
  {
    path: '/login',
    element: <LoginPage />,
  },

  // Admin routes
  {
    path: '/admin',
    element: <AdminLayout />,
    children: [
      {
        index: true,
        element: <DashboardPage />,
      },
      {
        path: 'transportistas',
        element: <TransportistasListPage />,
      },
      {
        path: 'transportistas/new',
        element: <TransportistaNuevoPage />,
      },
      {
        path: 'transportistas/:id',
        element: <TransportistaDetallePage />,
      },
      {
        path: 'expirations',
        element: <ExpirationsPage />,
      },
      {
        path: 'calendar',
        element: <CalendarPage />,
      },
      {
        path: 'settings',
        element: <SettingsPage />,
      },
    ],
  },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
