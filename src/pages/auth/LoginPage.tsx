import { Navigate } from 'react-router-dom'
import { LoginForm } from '@/components/auth/LoginForm'
import { useAuth } from '@/hooks/useAuth'
import { ROUTES } from '@/config/constants'
import { Loader2 } from 'lucide-react'

export function LoginPage() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-moove-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (user) {
    return <Navigate to={ROUTES.ADMIN} replace />
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-moove-background p-4">
      <LoginForm />
    </div>
  )
}
