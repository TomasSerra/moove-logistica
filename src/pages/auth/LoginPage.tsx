import { Navigate } from 'react-router-dom'
import { LoginForm } from '@/components/auth/LoginForm'
import { Logo } from '@/components/brand/Logo'
import { Truck } from '@/components/brand/Truck'
import { BackLink } from '@/components/common/PageHeader'
import { ROUTES } from '@/config/constants'
import { useAuth } from '@/hooks/useAuth'

export function LoginPage() {
  const { user, loading } = useAuth()

  if (user && !loading) return <Navigate to={ROUTES.ADMIN} replace />

  return (
    <main
      id="main"
      tabIndex={-1}
      className="flex min-h-dvh flex-col px-4 pb-8 pt-[max(1rem,env(safe-area-inset-top))] outline-none"
    >
      <div className="mx-auto w-full max-w-6xl">
        <BackLink to={ROUTES.HOME} label="Inicio" />
      </div>
      <div className="m-auto w-full max-w-sm">
        <Truck road className="truck-enter mx-auto !w-40 text-brand" />
        <Logo className="mx-auto mt-7 h-16" />
        <h1 className="mt-7 text-center text-xl font-semibold tracking-tight">Panel de administración</h1>
        <p className="mb-7 mt-1 text-center text-muted-foreground">Ingresa con tu cuenta de administrador.</p>
        <LoginForm />
      </div>
    </main>
  )
}
