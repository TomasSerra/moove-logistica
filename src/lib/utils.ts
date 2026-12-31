import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import type { Transportista } from "@/types/transportista"
import { VEHICLE_PHOTOS } from "@/config/vehicles"
import { getExpirationStatus } from "./date-utils"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export type TransportistaStatus = 'activo' | 'habilitado' | 'inactivo'

function hasVehiclePhotos(carrier: Transportista) {
  return VEHICLE_PHOTOS.every(({ key }) => !!carrier.vehiclePhotos?.[key]) || !!carrier.vehicleImages?.urls.length
}

// Check if transportista has all required documentation
export function hasAllDocumentation(transportista: Transportista): boolean {
  // Photo
  if (!transportista.photoUrl) return false

  // ID Document (front and back)
  if (!transportista.idDocument.frontUrl || !transportista.idDocument.backUrl) return false

  // Driver License (front, back, and expiration)
  if (!transportista.driverLicense?.url || !transportista.driverLicense?.backUrl || !transportista.driverLicense?.expirationDate) return false

  // VTV (document and expiration)
  if (!transportista.vehicleInspection?.url || !transportista.vehicleInspection?.expirationDate) return false

  // Insurance (document and expiration)
  if (!transportista.insurancePolicy?.url || !transportista.insurancePolicy?.expirationDate) return false

  // Vehicle Registration (front and back)
  if (!transportista.vehicleRegistration?.url || !transportista.vehicleRegistration?.backUrl) return false

  // SENASA (document and expiration)
  if (!transportista.senasa?.url || !transportista.senasa?.expirationDate) return false

  // Health Card (document and expiration)
  if (!transportista.healthCard?.url || !transportista.healthCard?.expirationDate) return false

  // Municipal Permit (document and expiration)
  if (!transportista.municipalPermit?.url || !transportista.municipalPermit?.expirationDate) return false

  // Disinfection Certificate (document and expiration)
  if (!transportista.disinfectionCert?.url || !transportista.disinfectionCert?.expirationDate) return false

  // Accept the earlier gallery or the four labeled photos
  if (!hasVehiclePhotos(transportista)) return false

  return true
}

// Get transportista status
export function getTransportistaStatus(transportista: Transportista): TransportistaStatus {
  if (!transportista.active) {
    return 'inactivo'
  }

  if (transportista.enabled) {
    return 'habilitado'
  }

  return 'activo'
}

// Get status label in Spanish
export function getTransportistaStatusLabel(status: TransportistaStatus, count = 1): string {
  switch (status) {
    case 'habilitado':
      return count === 1 ? 'Habilitado' : 'Habilitados'
    // Active, but not enabled to work yet
    case 'activo':
      return 'Sin habilitar'
    case 'inactivo':
      return count === 1 ? 'Inactivo' : 'Inactivos'
  }
}

// Get status badge variant
export function getTransportistaStatusVariant(status: TransportistaStatus): 'success' | 'warning' | 'secondary' {
  switch (status) {
    case 'habilitado':
      return 'success'
    case 'activo':
      return 'warning'
    case 'inactivo':
      return 'secondary'
  }
}

// Get list of missing documents
export function getMissingDocuments(transportista: Transportista): string[] {
  const missing: string[] = []

  if (!transportista.photoUrl) missing.push('Foto de Perfil')
  if (!transportista.idDocument.frontUrl) missing.push('DNI Frente')
  if (!transportista.idDocument.backUrl) missing.push('DNI Dorso')
  if (!transportista.driverLicense?.url) missing.push('Registro de Conducir Frente')
  if (!transportista.driverLicense?.backUrl) missing.push('Registro de Conducir Dorso')
  if (!transportista.driverLicense?.expirationDate) missing.push('Vencimiento Registro de Conducir')
  if (!transportista.vehicleInspection?.url) missing.push('VTV')
  if (!transportista.vehicleInspection?.expirationDate) missing.push('Vencimiento VTV')
  if (!transportista.insurancePolicy?.url) missing.push('Póliza de Seguro')
  if (!transportista.insurancePolicy?.expirationDate) missing.push('Vencimiento Póliza de Seguro')
  if (!transportista.vehicleRegistration?.url) missing.push('Cédula Verde Frente')
  if (!transportista.vehicleRegistration?.backUrl) missing.push('Cédula Verde Dorso')
  if (!transportista.senasa?.url) missing.push('SENASA')
  if (!transportista.senasa?.expirationDate) missing.push('Vencimiento SENASA')
  if (!transportista.healthCard?.url) missing.push('Libreta Sanitaria')
  if (!transportista.healthCard?.expirationDate) missing.push('Vencimiento Libreta Sanitaria')
  if (!transportista.municipalPermit?.url) missing.push('Habilitación Municipal')
  if (!transportista.municipalPermit?.expirationDate) missing.push('Vencimiento Habilitación Municipal')
  if (!transportista.disinfectionCert?.url) missing.push('Certificado de Desinfección')
  if (!transportista.disinfectionCert?.expirationDate) missing.push('Vencimiento Certificado de Desinfección')
  if (!hasVehiclePhotos(transportista)) missing.push('Imágenes del Vehículo')

  return missing
}

// Get list of expired documents
export function getExpiredDocuments(transportista: Transportista): string[] {
  const expired: string[] = []

  if (transportista.driverLicense?.expirationDate) {
    const status = getExpirationStatus(transportista.driverLicense.expirationDate)
    if (status === 'expired') expired.push('Registro de Conducir')
  }
  if (transportista.vehicleInspection?.expirationDate) {
    const status = getExpirationStatus(transportista.vehicleInspection.expirationDate)
    if (status === 'expired') expired.push('VTV')
  }
  if (transportista.insurancePolicy?.expirationDate) {
    const status = getExpirationStatus(transportista.insurancePolicy.expirationDate)
    if (status === 'expired') expired.push('Póliza de Seguro')
  }
  if (transportista.senasa?.expirationDate) {
    const status = getExpirationStatus(transportista.senasa.expirationDate)
    if (status === 'expired') expired.push('SENASA')
  }
  if (transportista.healthCard?.expirationDate) {
    const status = getExpirationStatus(transportista.healthCard.expirationDate)
    if (status === 'expired') expired.push('Libreta Sanitaria')
  }
  if (transportista.municipalPermit?.expirationDate) {
    const status = getExpirationStatus(transportista.municipalPermit.expirationDate)
    if (status === 'expired') expired.push('Habilitación Municipal')
  }
  if (transportista.disinfectionCert?.expirationDate) {
    const status = getExpirationStatus(transportista.disinfectionCert.expirationDate)
    if (status === 'expired') expired.push('Certificado de Desinfección')
  }

  return expired
}
