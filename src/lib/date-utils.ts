import {
  format,
  differenceInDays,
  addDays,
  parseISO,
  startOfDay,
} from 'date-fns'
import { es } from 'date-fns/locale'
import type { Timestamp } from 'firebase/firestore'

export function timestampToDate(timestamp: Timestamp | undefined): Date | null {
  if (!timestamp) return null
  return timestamp.toDate()
}

export function formatDate(
  date: Date | Timestamp | null | undefined,
  formatStr = 'dd/MM/yyyy'
): string {
  if (!date) return '-'

  const dateObj = date instanceof Date ? date : date.toDate()
  return format(dateObj, formatStr, { locale: es })
}

export function formatDateLong(date: Date | Timestamp | null | undefined): string {
  return formatDate(date, "d 'de' MMMM 'de' yyyy")
}

export function getDaysUntilExpiration(
  expirationDate: Date | Timestamp | null | undefined
): number {
  if (!expirationDate) return 0

  const dateObj =
    expirationDate instanceof Date ? expirationDate : expirationDate.toDate()
  const today = startOfDay(new Date())
  const expDate = startOfDay(dateObj)

  return differenceInDays(expDate, today)
}

export type ExpirationStatus = 'valid' | 'warning' | 'critical' | 'expired'

export function getExpirationStatus(
  expirationDate: Date | Timestamp | null | undefined,
  warningDays: number = 30,
  criticalDays: number = 7
): ExpirationStatus {
  const daysRemaining = getDaysUntilExpiration(expirationDate)

  if (daysRemaining < 0) return 'expired'
  if (daysRemaining <= criticalDays) return 'critical'
  if (daysRemaining <= warningDays) return 'warning'
  return 'valid'
}

export function getStatusColor(status: ExpirationStatus): string {
  const colors = {
    valid: 'text-green-400',
    warning: 'text-yellow-400',
    critical: 'text-orange-400',
    expired: 'text-red-400',
  }
  return colors[status]
}

export function getStatusBgColor(status: ExpirationStatus): string {
  const colors = {
    valid: 'bg-green-500/20',
    warning: 'bg-yellow-500/20',
    critical: 'bg-orange-500/20',
    expired: 'bg-red-500/20',
  }
  return colors[status]
}

export function getStatusLabel(status: ExpirationStatus): string {
  const labels = {
    valid: 'Vigente',
    warning: 'Por vencer',
    critical: 'Crítico',
    expired: 'Vencido',
  }
  return labels[status]
}

export function isExpired(
  expirationDate: Date | Timestamp | null | undefined
): boolean {
  if (!expirationDate) return false
  return getExpirationStatus(expirationDate) === 'expired'
}

export function getNextMonthDates(): { start: Date; end: Date } {
  const today = new Date()
  const end = addDays(today, 30)
  return { start: today, end }
}

export function parseStringDate(dateString: string): Date {
  return parseISO(dateString)
}

export function dateToInputValue(date: Date | null | undefined): string {
  if (!date) return ''
  return format(date, 'yyyy-MM-dd')
}
