import { Outlet, Link } from 'react-router-dom'
import { Toaster } from 'sonner'
import { ROUTES } from '@/config/constants'

export function PublicLayout() {
  return (
    <div className="min-h-screen bg-moove-background">
      {/* Header */}
      <header className="border-b border-moove-border bg-moove-surface">
        <div className="container mx-auto px-4 py-4">
          <Link to={ROUTES.HOME} className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-primary">MOOVE</h1>
            <span className="text-xs text-muted-foreground">LOGÍSTICA</span>
          </Link>
        </div>
      </header>

      {/* Main content */}
      <main className="container mx-auto px-4 py-8">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-moove-border bg-moove-surface mt-auto">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} Moove Logística. Todos los derechos reservados.
            </div>
            <nav className="flex gap-4 text-sm">
              <Link
                to={ROUTES.TRANSPORTISTAS_PUBLIC}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                Transportistas
              </Link>
            </nav>
          </div>
        </div>
      </footer>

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
