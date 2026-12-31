import { DOCUMENTS } from '@/config/documents'
import { VEHICLE_PHOTO_SLOTS, VEHICLE_SIZES } from '@/config/vehicles'
import type { CarrierAddress, Transportista } from '@/types/transportista'
import { isPastDateInput, isValidDateInput, readPath } from './documents'

export const CARRIER_DOCUMENTS = DOCUMENTS.filter(({ gallery }) => !gallery)

export function getCarrierDocumentDateError(
  date: string,
  previousDate: string,
  renewing: boolean,
  hasNewFiles: boolean
): string | undefined {
  if (!isValidDateInput(date)) return 'Ingresa una fecha de vencimiento válida.'
  if (!renewing && (!previousDate || date === previousDate)) return
  if (isPastDateInput(date)) return 'Indica el vencimiento del documento nuevo. La fecha no puede haber pasado.'
  if (!hasNewFiles) return 'Adjunta todos los archivos del documento nuevo para actualizar el vencimiento.'
}

export function isAddressComplete(address?: CarrierAddress) {
  return !!(address?.locality.trim() && address.street.trim() && address.number.trim())
}

export function isVehicleComplete(carrier: Transportista) {
  const { vehicle } = carrier
  return !!(vehicle?.brand.trim() && vehicle.model.trim() && vehicle.size in VEHICLE_SIZES &&
    Number.isInteger(vehicle.year) && vehicle.year >= 1900 && vehicle.year <= new Date().getFullYear() + 1 &&
    /^[A-Z0-9]{2,10}$/.test(vehicle.plate) && VEHICLE_PHOTO_SLOTS.every(({ path }) => readPath(carrier, path)))
}

export function normalizePlate(value: string) {
  return value.toUpperCase().replace(/[\s-]/g, '')
}

export const OPTIONAL_FORM_DOCUMENTS = CARRIER_DOCUMENTS.filter(({ section }) => section === 'permits')

export function getRequestedFormDocuments(permits: string | null) {
  const selected = permits?.split(',')
  return CARRIER_DOCUMENTS.filter(({ section, key }) =>
    section !== 'permits' || !selected || selected.includes(key)
  )
}
