import {
  format,
  differenceInDays,
  addDays,
  parseISO,
  startOfDay,
} from 'date-fns'
import { es } from 'date-fns/locale'
import type { Timestamp } from 'firebase/firestore'

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Date inputs are stored as UTC midnight of the chosen day. Read west of Greenwich
 * (Argentina is UTC-3) that instant falls on the previous day, so date-only values
 * are rebuilt as local midnight. Real timestamps such as createdAt pass through.
 */
function toLocalDate(date: Date | Timestamp): Date {
  const value = date instanceof Date ? date : date.toDate()
  if (value.getTime() % DAY_MS !== 0) return value
  return new Date(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate())
}

export function timestampToDate(timestamp: Timestamp | undefined): Date | null {
  if (!timestamp) return null
  return toLocalDate(timestamp)
}

export function formatDate(
  date: Date | Timestamp | null | undefined,
  formatStr = 'dd/MM/yyyy'
): string {
  if (!date) return '-'

  return format(toLocalDate(date), formatStr, { locale: es })
}

export function formatDateLong(date: Date | Timestamp | null | undefined): string {
  return formatDate(date, "d 'de' MMMM 'de' yyyy")
}

export function getDaysUntilExpiration(
  expirationDate: Date | Timestamp | null | undefined
): number {
  if (!expirationDate) return 0

  const today = startOfDay(new Date())
  const expDate = startOfDay(toLocalDate(expirationDate))

  return differenceInDays(expDate, today)
}

export function describeDaysRemaining(days: number): string {
  if (days < -1) return `Venció hace ${-days} días`
  if (days === -1) return 'Venció ayer'
  if (days === 0) return 'Vence hoy'
  if (days === 1) return 'Vence mañana'
  return `Vence en ${days} días`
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

export function getStatusBgColor(status: ExpirationStatus): string {
  const colors = {
    valid: 'bg-status-valid/[0.12]',
    warning: 'bg-status-warning/[0.13]',
    critical: 'bg-status-critical/[0.13]',
    expired: 'bg-status-expired/[0.12]',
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
