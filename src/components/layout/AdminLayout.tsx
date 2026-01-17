import { Navigate, Outlet } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { Sidebar } from './Sidebar'
import { ROUTES } from '@/config/constants'
import { Toaster } from 'sonner'

export function AdminLayout() {
  const { user, userData, loading, isAdmin } = useAuth()

  // Show loader while auth is loading OR while userData is being fetched for a logged-in user
  if (loading || (user && userData === null)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-moove-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to={ROUTES.LOGIN} replace />
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-moove-background">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-destructive mb-2">
            Acceso Denegado
          </h1>
          <p className="text-muted-foreground">
            No tienes permisos para acceder a esta sección.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-moove-background">
      <Sidebar />
      <main className="md:ml-64">
        <div className="p-4 md:p-8 pt-16 md:pt-8">
          <Outlet />
        </div>
      </main>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1f1f1f',
            border: '1px solid #2a2a2a',
            color: '#fff',
          },
          classNames: {
            success: 'bg-green-900/90 border-green-700 text-green-100',
            error: 'bg-red-900/90 border-red-700 text-red-100',
          },
        }}
      />
    </div>
  )
}
