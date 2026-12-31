export const CARRIER_PDF_GROUPS = [
  { key: 'profilePhoto', label: 'Foto de perfil', selected: true },
  { key: 'statusAndLocality', label: 'Estado y localidad', selected: true },
  { key: 'contact', label: 'Datos de contacto', selected: false },
  { key: 'vehicle', label: 'Datos del vehículo', selected: true },
  { key: 'vehiclePhotos', label: 'Fotos del vehículo', selected: true },
  { key: 'documents', label: 'Documentación', selected: false },
] as const

export type CarrierPdfGroup = (typeof CARRIER_PDF_GROUPS)[number]['key']
