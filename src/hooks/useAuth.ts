import { useContext, useState } from 'react'
import { signIn } from '@/lib/firebase/auth'

import { AuthContext } from '@/contexts/auth-context'

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export function useLogin() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const login = async (email: string, password: string): Promise<boolean> => {
    setIsLoading(true)
    setError(null)

    try {
      await signIn(email, password)
      return true
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Error de autenticación'

      if (errorMessage.includes('auth/invalid-credential')) {
        setError('Credenciales inválidas')
      } else if (errorMessage.includes('auth/user-not-found')) {
        setError('Usuario no encontrado')
      } else if (errorMessage.includes('auth/wrong-password')) {
        setError('Contraseña incorrecta')
      } else if (errorMessage.includes('auth/too-many-requests')) {
        setError('Demasiados intentos. Intente más tarde.')
      } else {
        setError('Error al iniciar sesión')
      }
      return false
    } finally {
      setIsLoading(false)
    }
  }

  return {
    login,
    isLoading,
    error,
    clearError: () => setError(null),
  }
}
