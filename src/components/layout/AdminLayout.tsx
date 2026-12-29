import { LogOut, ShieldX } from 'lucide-react'
import { Navigate, Outlet } from 'react-router-dom'
import { TruckLoader } from '@/components/brand/TruckLoader'
import { StateMessage } from '@/components/common/StateMessage'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@/config/constants'
import { useAuth } from '@/hooks/useAuth'
import { useScrollMemory } from '@/hooks/useScrollMemory'
import { Sidebar } from './Sidebar'
import { TabBar } from './TabBar'

export function AdminLayout() {
  const { user, loading, isAdmin, logout } = useAuth()

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <TruckLoader label="Abriendo el panel" />
      </div>
    )
  }

  if (!user) return <Navigate to={ROUTES.LOGIN} replace />

  if (!isAdmin) {
    return (
      <main id="main" tabIndex={-1} className="grid min-h-dvh place-items-center p-4 outline-none">
        <StateMessage
          as="h1"
          icon={ShieldX}
          hue={4}
          title="Acceso denegado"
          description="Tu cuenta no tiene permisos de administrador. Pídele acceso a quien gestiona el sistema."
        >
          <Button onClick={() => void logout()}>
            <LogOut />
            Cerrar sesión
          </Button>
        </StateMessage>
      </main>
    )
  }

  return <AdminShell />
}

function AdminShell() {
  const mainRef = useScrollMemory<HTMLElement>()

  // On phones only <main> scrolls. If the page itself did, the browser would collapse its
  // toolbar and bounce at the ends, dragging the tab bar along.
  return (
    <div className="max-lg:h-dvh max-lg:overflow-hidden lg:min-h-dvh lg:pl-64">
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-card px-4 py-3 font-semibold shadow-float focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Ir al contenido
      </a>
      <Sidebar />
      <main
        ref={mainRef}
        id="main"
        tabIndex={-1}
        className="outline-none max-lg:h-full max-lg:overflow-y-auto max-lg:overscroll-contain max-lg:[scroll-padding-block:1.5rem_calc(var(--tabbar-height)+var(--tabbar-gap)+1rem)]"
      >
        <div className="mx-auto max-w-6xl px-4 pb-[calc(var(--tabbar-height)+var(--tabbar-gap)+2rem)] pt-[max(1.5rem,env(safe-area-inset-top))] sm:px-6 lg:px-10 lg:py-10">
          <Outlet />
        </div>
      </main>
      <TabBar onReselect={() => mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' })} />
    </div>
  )
}
