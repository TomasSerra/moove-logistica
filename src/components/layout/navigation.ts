import { House, Settings, TimerReset, UsersRound } from 'lucide-react'
import { ROUTES } from '@/config/constants'

export const NAV_ITEMS = [
  { label: 'Inicio', icon: House, href: ROUTES.ADMIN, end: true },
  { label: 'Transportistas', icon: UsersRound, href: ROUTES.ADMIN_TRANSPORTISTAS },
  { label: 'Vencimientos', icon: TimerReset, href: ROUTES.ADMIN_EXPIRATIONS },
  { label: 'Configuración', icon: Settings, href: ROUTES.ADMIN_SETTINGS },
]
