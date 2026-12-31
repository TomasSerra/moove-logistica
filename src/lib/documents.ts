import { Timestamp } from 'firebase/firestore'
import { VEHICLE_PHOTO_SLOTS } from '@/config/vehicles'
import { DOCUMENTS, type DocumentDefinition } from '@/config/documents'
import type { Transportista } from '@/types/transportista'
import { formatDate, getExpirationStatus, type ExpirationStatus } from './date-utils'

/** Reads a Firestore field path, for example `driverLicense.backUrl`. */
export function readPath(transportista: Transportista, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>((value, key) => (value as Record<string, unknown> | undefined)?.[key], transportista)
}

type Reader = (path: string) => unknown

export function isDocumentComplete(definition: DocumentDefinition, read: Reader): boolean {
  if (definition.gallery) {
    return VEHICLE_PHOTO_SLOTS.every(({ path }) => !!read(path)) ||
      ((read(definition.gallery.path) as string[] | undefined)?.length ?? 0) > 0
  }
  return (
    definition.files.every((file) => !!read(file.path)) &&
    (!definition.expirationPath || !!read(definition.expirationPath))
  )
}

/** What is still missing, in words: "frente", "dorso", "vencimiento". */
export function getMissingParts(definition: DocumentDefinition, read: Reader): string[] {
  if (definition.gallery) return isDocumentComplete(definition, read) ? [] : ['fotos']
  return [
    ...definition.files.filter(({ path }) => !read(path)).map(({ label }) => label.toLowerCase()),
    ...(definition.expirationPath && !read(definition.expirationPath) ? ['vencimiento'] : []),
  ]
}

export function countCompleteDocuments(transportista: Transportista): number {
  return DOCUMENTS.filter((definition) =>
    isDocumentComplete(definition, (path) => readPath(transportista, path))
  ).length
}

/** Index of the first incomplete document, or -1 when everything is there. */
export function findFirstIncomplete(read: Reader): number {
  return DOCUMENTS.findIndex((definition) => !isDocumentComplete(definition, read))
}

export function getExpiration(definition: DocumentDefinition, read: Reader): Timestamp | undefined {
  if (!definition.expirationPath) return undefined
  return (read(definition.expirationPath) as Timestamp | null | undefined) ?? undefined
}

/** Status of a document with a due date, or null when it has no date loaded. */
export function getDocumentStatus(
  definition: DocumentDefinition,
  read: Reader,
  warningDays?: number,
  criticalDays?: number
): ExpirationStatus | null {
  const expiration = getExpiration(definition, read)
  return expiration ? getExpirationStatus(expiration, warningDays, criticalDays) : null
}

/** Copy of the record with those field paths replaced. */
export function withValues(transportista: Transportista, values: Record<string, unknown>): Transportista {
  const copy: Record<string, unknown> = { ...transportista }
  Object.entries(values).forEach(([path, value]) => {
    const [field, key] = path.split('.')
    copy[field] = key ? { ...(copy[field] as object | undefined), [key]: value } : value
  })
  return copy as unknown as Transportista
}

/** Documents that already expired or are about to. */
export function getDocumentsToRenew(transportista: Transportista, criticalDays?: number): DocumentDefinition[] {
  return DOCUMENTS.filter((definition) => {
    const status = getDocumentStatus(definition, (path) => readPath(transportista, path), undefined, criticalDays)
    return status === 'expired' || status === 'critical'
  })
}

/** Next document still pending after `from`, wrapping around. -1 when none is left. */
export function findNextPending(
  documents: DocumentDefinition[],
  isDone: (definition: DocumentDefinition) => boolean,
  from: number
): number {
  for (let step = 1; step <= documents.length; step++) {
    const index = (from + step) % documents.length
    if (!isDone(documents[index])) return index
  }
  return -1
}

/**
 * Where to go after completing or skipping a document. Skipped ones are not offered again,
 * so skipping always ends: in 'paused' when something is still missing.
 */
export function findNextStep(
  documents: DocumentDefinition[],
  isDone: (definition: DocumentDefinition) => boolean,
  skipped: ReadonlySet<string>,
  from: number
): number | 'done' | 'paused' {
  const next = findNextPending(documents, (item) => isDone(item) || skipped.has(item.key), from)
  if (next !== -1) return next
  return documents.every(isDone) ? 'done' : 'paused'
}

export function expirationToInput(expiration: Timestamp | undefined): string {
  return expiration ? formatDate(expiration, 'yyyy-MM-dd') : ''
}

/** Stored as UTC midnight, the format every existing record uses. */
export function inputToExpiration(value: string): Timestamp {
  return Timestamp.fromDate(new Date(value))
}

/** Date inputs emit half-typed years such as 0002, which must never be saved. */
export function isValidDateInput(value: string): boolean {
  const year = Number(value.slice(0, 4))
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && year >= 2000 && year <= 2100
}

export function isPastDateInput(value: string): boolean {
  return value < formatDate(new Date(), 'yyyy-MM-dd')
}

export function normalizeIdNumber(value: string): string {
  return value.replace(/\D/g, '')
}

export function isImageUrl(url: string): boolean {
  return /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(url)
}
