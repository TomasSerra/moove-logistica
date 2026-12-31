import { createContext } from 'react'
import type { User as FirebaseUser } from 'firebase/auth'
import type { User } from '@/types/configuracion'

export interface AuthContextType {
  user: FirebaseUser | null
  userData: User | null
  loading: boolean
  isAdmin: boolean
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined)
