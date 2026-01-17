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

export const DOCUMENT_LABELS: Record<string, string> = {
  [DOCUMENT_TYPES.ID_FRONT]: 'DNI (Frente)',
  [DOCUMENT_TYPES.ID_BACK]: 'DNI (Dorso)',
  [DOCUMENT_TYPES.DRIVER_LICENSE]: 'Registro de Conducir',
  [DOCUMENT_TYPES.DRIVER_LICENSE_BACK]: 'Registro de Conducir (Dorso)',
  [DOCUMENT_TYPES.VEHICLE_INSPECTION]: 'VTV',
  [DOCUMENT_TYPES.INSURANCE_POLICY]: 'Póliza de Seguro',
  [DOCUMENT_TYPES.VEHICLE_REGISTRATION]: 'Cédula Verde (Frente)',
  [DOCUMENT_TYPES.VEHICLE_REGISTRATION_BACK]: 'Cédula Verde (Dorso)',
  [DOCUMENT_TYPES.SENASA]: 'SENASA',
  [DOCUMENT_TYPES.HEALTH_CARD]: 'Libreta Sanitaria',
  [DOCUMENT_TYPES.MUNICIPAL_PERMIT]: 'Habilitación Municipal',
  [DOCUMENT_TYPES.DISINFECTION_CERT]: 'Certificado de Desinfección',
  [DOCUMENT_TYPES.PHOTO]: 'Foto de Perfil',
  [DOCUMENT_TYPES.VEHICLE]: 'Imágenes del Vehículo',
}

export const DEFAULT_CONFIG = {
  warningDays: 30,
  criticalDays: 7,
  companyName: 'Moove Logistics',
  publicWebEnabled: true,
}

export const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
export const COMPRESSION_OPTIONS = {
  maxSizeMB: 1,
  maxWidthOrHeight: 1920,
  useWebWorker: true,
}

export const ROUTES = {
  // Public
  HOME: '/',
  TRANSPORTISTAS_PUBLIC: '/transportistas',
  TRANSPORTISTA_PUBLIC: '/transportistas/:id',
  FORM: '/form/:uniqueLink',
  FORM_EXPIRED: '/form/:uniqueLink/expired',
  LOGIN: '/login',

  // Admin
  ADMIN: '/admin',
  ADMIN_TRANSPORTISTAS: '/admin/transportistas',
  ADMIN_TRANSPORTISTA_NEW: '/admin/transportistas/new',
  ADMIN_TRANSPORTISTA_DETAIL: '/admin/transportistas/:id',
  ADMIN_EXPIRATIONS: '/admin/expirations',
  ADMIN_CALENDAR: '/admin/calendar',
  ADMIN_SETTINGS: '/admin/settings',
} as const
