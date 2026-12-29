import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { User as FirebaseUser } from 'firebase/auth'
import type { User } from '@/types/configuracion'
import { subscribeToAuthChanges, getUserData, signOut } from '@/lib/firebase/auth'

interface AuthContextType {
  user: FirebaseUser | null
  userData: User | null
  loading: boolean
  isAdmin: boolean
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<FirebaseUser | null>(null)
  const [userData, setUserData] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = subscribeToAuthChanges(async (firebaseUser) => {
      setUser(firebaseUser)

      if (firebaseUser) {
        // Stay in loading until the profile settles, so a user without one
        // reaches "Acceso denegado" instead of an endless loader.
        setLoading(true)
        try {
          setUserData(await getUserData(firebaseUser.uid))
        } catch (error) {
          console.error('Error loading user profile:', error)
          setUserData(null)
        }
      } else {
        setUserData(null)
      }

      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  const logout = async () => {
    await signOut()
    setUser(null)
    setUserData(null)
  }

  const isAdmin = userData?.active === true

  const value: AuthContextType = {
    user,
    userData,
    loading,
    isAdmin,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
