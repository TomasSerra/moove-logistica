import { Timestamp } from 'firebase/firestore'
import { describe, expect, it } from 'vitest'
import { DOCUMENTS } from '@/config/documents'
import type { Transportista } from '@/types/transportista'
import { getCarrierDocumentDateError } from './carrier-form'
import { formatDate, getDaysUntilExpiration } from './date-utils'
import { getIdNumberError } from './id-number'
import {
  expirationToInput,
  findFirstIncomplete,
  findNextPending,
  findNextStep,
  getDocumentsToRenew,
  getMissingParts,
  inputToExpiration,
  isDocumentComplete,
  isValidDateInput,
  normalizeIdNumber,
  readPath,
  withValues,
} from './documents'

function dayFromNow(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return formatDate(date, 'yyyy-MM-dd')
}

const expiring = (days: number) => ({ url: 'x.jpg', expirationDate: inputToExpiration(dayFromNow(days)) })

function carrier(fields: Partial<Transportista> = {}): Transportista {
  return {
    id: 't1',
    firstName: 'Juan',
    lastName: 'Pérez',
    idDocument: { number: '28456123' },
    uniqueLink: 'link',
    active: true,
    enabled: false,
    createdBy: 'u1',
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    ...fields,
  }
}

const reader = (transportista: Transportista) => (path: string) => readPath(transportista, path)

describe('expiration dates in Argentina', () => {
  it('runs west of UTC, where the bug appeared', () => {
    expect(new Date().getTimezoneOffset()).toBe(180)
  })

  it('shows the same day the user picked', () => {
    const stored = Timestamp.fromDate(new Date('2026-05-10'))
    expect(formatDate(stored)).toBe('10/05/2026')
    expect(expirationToInput(stored)).toBe('2026-05-10')
  })

  it('counts days from the picked day', () => {
    expect(getDaysUntilExpiration(inputToExpiration(dayFromNow(0)))).toBe(0)
    expect(getDaysUntilExpiration(inputToExpiration(dayFromNow(7)))).toBe(7)
  })

  it('keeps real timestamps in local time', () => {
    expect(formatDate(new Date('2026-05-10T01:30:00Z'), 'dd/MM HH:mm')).toBe('09/05 22:30')
  })

  it('rejects half-typed years', () => {
    expect(isValidDateInput('0002-05-10')).toBe(false)
    expect(isValidDateInput('')).toBe(false)
    expect(isValidDateInput('2027-05-10')).toBe(true)
  })
})

describe('document fields', () => {
  it('gives every file, date and gallery its own field', () => {
    const paths = DOCUMENTS.flatMap((d) => [
      ...d.files.map((f) => f.path),
      ...(d.expirationPath ? [d.expirationPath] : []),
      ...(d.gallery ? [d.gallery.path] : []),
    ])
    expect(new Set(paths).size).toBe(paths.length)
    expect(paths).toContain('driverLicense.backUrl')
    expect(paths).toContain('idDocument.frontUrl')
  })

  it('needs front, back and date before a license is complete', () => {
    const license = DOCUMENTS.find((d) => d.key === 'driver_license')!
    const partial = carrier({ driverLicense: expiring(90) })
    expect(isDocumentComplete(license, reader(partial))).toBe(false)
    const full = carrier({ driverLicense: { ...expiring(90), backUrl: 'y.jpg' } })
    expect(isDocumentComplete(license, reader(full))).toBe(true)
  })
})

describe('resuming the form', () => {
  it('starts at the first missing document', () => {
    expect(findFirstIncomplete(reader(carrier()))).toBe(0)
    expect(findFirstIncomplete(reader(carrier({ photoUrl: 'p.jpg' })))).toBe(1)
  })
})

describe('renewing expired documents', () => {
  it('requires every new file to update an existing expiration, even from the regular editor', () => {
    const previous = dayFromNow(-1)
    const next = dayFromNow(90)
    expect(getCarrierDocumentDateError(next, previous, true, false)).toBeDefined()
    expect(getCarrierDocumentDateError(next, previous, false, false)).toBeDefined()
    expect(getCarrierDocumentDateError(next, previous, true, true)).toBeUndefined()
  })

  it('rejects past dates during renewal and accepts the original date when completing a record', () => {
    const previous = dayFromNow(-10)
    expect(getCarrierDocumentDateError(dayFromNow(-1), previous, true, true)).toBeDefined()
    expect(getCarrierDocumentDateError(previous, previous, false, false)).toBeUndefined()
  })

  it.each([
    [2, { vehicleInspection: expiring(-8), senasa: expiring(3) }],
    [3, { driverLicense: expiring(-20), vehicleInspection: expiring(-8), senasa: expiring(3) }],
  ])('visits all %i documents without skipping any', (count, fields) => {
    const list = getDocumentsToRenew(carrier({ ...fields, healthCard: expiring(200) }))
    expect(list).toHaveLength(count)

    const visited: string[] = []
    const done = new Set<string>()
    let index = 0
    while (index !== -1) {
      visited.push(list[index].key)
      done.add(list[index].key)
      index = findNextPending(list, (d) => done.has(d.key), index)
    }
    expect(visited).toEqual(list.map((d) => d.key))
  })
})

describe('what is about to expire', () => {
  it('follows the days set in the panel', () => {
    const record = carrier({ senasa: expiring(12) })
    expect(getDocumentsToRenew(record)).toHaveLength(0)
    expect(getDocumentsToRenew(record, 15).map((d) => d.key)).toEqual(['senasa'])
  })

  it('notices a date saved during the visit', () => {
    const record = carrier({ senasa: expiring(200) })
    const updated = withValues(record, { 'senasa.expirationDate': expiring(-1).expirationDate, photoUrl: 'p.jpg' })
    expect(getDocumentsToRenew(updated).map((d) => d.key)).toEqual(['senasa'])
    expect(updated.senasa?.url).toBe('x.jpg')
    expect(updated.photoUrl).toBe('p.jpg')
    expect(getDocumentsToRenew(record)).toHaveLength(0)
  })
})

describe('skipping documents', () => {
  const list = DOCUMENTS.slice(0, 4)
  const [first, second, third, fourth] = list
  const isOneOf = (...done: typeof list) => (d: (typeof list)[number]) => done.includes(d)

  it('offers each pending document once and then pauses', () => {
    const isDone = isOneOf(first, third)
    expect(findNextStep(list, isDone, new Set([second.key]), 1)).toBe(3)
    expect(findNextStep(list, isDone, new Set([second.key, fourth.key]), 3)).toBe('paused')
  })

  it('pauses after completing the last one when another was skipped', () => {
    expect(findNextStep(list, isOneOf(first, third, fourth), new Set([second.key]), 3)).toBe('paused')
  })

  it('finishes only when nothing is missing', () => {
    expect(findNextStep(list, () => true, new Set([second.key]), 3)).toBe('done')
  })
})

describe('id number', () => {
  it('only accepts numbers the form can check', () => {
    expect(getIdNumberError('28456123')).toBeNull()
    for (const wrong of ['', 'ABCDEFG', '123456', '12345678901']) expect(getIdNumberError(wrong)).not.toBeNull()
  })

  it('ignores dots and spaces', () => {
    expect(normalizeIdNumber(' 28.456.123 ')).toBe('28456123')
  })
})

describe('getMissingParts', () => {
  const license = DOCUMENTS.find(({ key }) => key === 'driver_license')!
  const missing = (fields: Partial<Transportista>) => getMissingParts(license, (path) => readPath(carrier(fields), path))

  it('names each missing file and the date', () => {
    expect(missing({})).toEqual(['frente', 'dorso', 'vencimiento'])
    expect(missing({ driverLicense: expiring(30) })).toEqual(['dorso'])
  })

  it('is empty when the document is complete', () => {
    expect(missing({ driverLicense: { ...expiring(30), backUrl: 'y.jpg' } })).toEqual([])
  })
})
