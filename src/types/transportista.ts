import type { Timestamp } from 'firebase/firestore'

export interface DocumentWithExpiration {
  url: string
  backUrl?: string
  expirationDate: Timestamp
}

export interface DocumentWithoutExpiration {
  url: string
  backUrl?: string
}

export interface CarrierAddress {
  locality: string
  street: string
  number: string
  unit: string
}

export interface CarrierVehicle {
  brand: string
  model: string
  size: 'grande' | 'chica' | 'auto'
  year: number
  plate: string
}

export interface CarrierVehiclePhotos {
  front?: string
  side?: string
  rear?: string
  cargo?: string
}

export interface Transportista {
  id: string
  firstName: string
  lastName: string
  phone?: string
  photoUrl?: string
  idDocument: {
    number: string
    frontUrl?: string
    backUrl?: string
  }
  driverLicense?: DocumentWithExpiration
  vehicleInspection?: Omit<DocumentWithExpiration, 'backUrl'>
  insurancePolicy?: Omit<DocumentWithExpiration, 'backUrl'>
  vehicleRegistration?: DocumentWithoutExpiration
  senasa?: Omit<DocumentWithExpiration, 'backUrl'>
  healthCard?: Omit<DocumentWithExpiration, 'backUrl'>
  address?: CarrierAddress
  vehicle?: CarrierVehicle
  vehiclePhotos?: CarrierVehiclePhotos
  vehicleImages?: {
    urls: string[]
  }
  municipalPermit?: Omit<DocumentWithExpiration, 'backUrl'>
  disinfectionCert?: Omit<DocumentWithExpiration, 'backUrl'>
  uniqueLink: string
  active: boolean
  enabled: boolean
  createdBy: string
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface TransportistaFormData {
  firstName: string
  lastName: string
  idNumber: string
  phone?: string
}

export type DocumentType =
  | 'id_front'
  | 'id_back'
  | 'driver_license'
  | 'driver_license_back'
  | 'vehicle_inspection'
  | 'insurance_policy'
  | 'vehicle_registration'
  | 'vehicle_registration_back'
  | 'senasa'
  | 'health_card'
  | 'municipal_permit'
  | 'disinfection_cert'
  | 'photo'
  | 'vehicle'

export interface Expiration {
  transportistaId: string
  transportistaName: string
  documentKey: DocumentType
  documentType: string
  expirationDate: Date
  daysRemaining: number
  status: 'valid' | 'warning' | 'critical' | 'expired'
}
