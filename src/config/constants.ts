export const COLLECTION_NAMES = {
  TRANSPORTISTAS: 'transportistas',
  USERS: 'users',
  CONFIGURATION: 'configuration',
} as const

export const DOCUMENT_TYPES = {
  ID_FRONT: 'id_front',
  ID_BACK: 'id_back',
  DRIVER_LICENSE: 'driver_license',
  DRIVER_LICENSE_BACK: 'driver_license_back',
  VEHICLE_INSPECTION: 'vehicle_inspection',
  INSURANCE_POLICY: 'insurance_policy',
  VEHICLE_REGISTRATION: 'vehicle_registration',
  VEHICLE_REGISTRATION_BACK: 'vehicle_registration_back',
  SENASA: 'senasa',
  HEALTH_CARD: 'health_card',
  MUNICIPAL_PERMIT: 'municipal_permit',
  DISINFECTION_CERT: 'disinfection_cert',
  PHOTO: 'photo',
  VEHICLE: 'vehicle',
} as const

export const DEFAULT_CONFIG = {
  warningDays: 30,
  criticalDays: 7,
  companyName: 'Moove Logistics',
}

export const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
/** Spelled out because `image/*` also lets in HEIC and GIF, which the storage rules reject. */
export const ACCEPT_IMAGES = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
}
export const COMPRESSION_OPTIONS = {
  maxSizeMB: 1,
  maxWidthOrHeight: 1920,
  useWebWorker: true,
}

export const ROUTES = {
  // Public
  HOME: '/',
  FORM: '/form/:uniqueLink',
  FORM_EXPIRED: '/form/:uniqueLink/expired',
  LOGIN: '/login',

  // Admin
  ADMIN: '/admin',
  ADMIN_TRANSPORTISTAS: '/admin/transportistas',
  ADMIN_TRANSPORTISTA_NEW: '/admin/transportistas/new',
  ADMIN_TRANSPORTISTA_DETAIL: '/admin/transportistas/:id',
  ADMIN_EXPIRATIONS: '/admin/expirations',
  ADMIN_SETTINGS: '/admin/settings',
} as const
