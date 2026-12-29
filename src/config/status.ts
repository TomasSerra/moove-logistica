import { AlarmClock, CircleCheck, CircleX, Clock, type LucideIcon } from 'lucide-react'
import type { ExpirationStatus } from '@/lib/date-utils'

interface StatusMeta {
  label: string
  plural: string
  icon: LucideIcon
  badge: 'success' | 'warning' | 'critical' | 'danger'
  dot: string
  /** Hue for the soft 3D tile. */
  hue: number
}

export const EXPIRATION_STATUS: Record<ExpirationStatus, StatusMeta> = {
  expired: { label: 'Vencido', plural: 'Vencidos', icon: CircleX, badge: 'danger', dot: 'bg-red-600 dark:bg-red-400', hue: 4 },
  critical: { label: 'Crítico', plural: 'Críticos', icon: AlarmClock, badge: 'critical', dot: 'bg-orange-500 dark:bg-orange-400', hue: 22 },
  warning: { label: 'Por vencer', plural: 'Por vencer', icon: Clock, badge: 'warning', dot: 'bg-yellow-400 dark:bg-yellow-300', hue: 44 },
  valid: { label: 'Vigente', plural: 'Vigentes', icon: CircleCheck, badge: 'success', dot: 'bg-emerald-500 dark:bg-emerald-400', hue: 140 },
}
