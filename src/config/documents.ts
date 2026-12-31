import {
  CarFront,
  CircleUserRound,
  ClipboardCheck,
  FileText,
  HeartPulse,
  IdCard,
  Landmark,
  ShieldCheck,
  SprayCan,
  Sprout,
  Truck,
  type LucideIcon,
} from 'lucide-react'
import { DOCUMENT_TYPES } from './constants'
import type { FrameId } from '@/lib/image-frame'
import type { DocumentType } from '@/types/transportista'

/** One uploadable file and the Firestore field that stores its URL. */
export interface FileSlot {
  type: DocumentType
  path: string
  label: string
  /** Shapes the document can have. The first one is the default. */
  frames: FrameId[]
  imageOnly?: boolean
}

export type SectionKey = 'driver' | 'vehicle' | 'permits'

export const SECTIONS: { key: SectionKey; label: string }[] = [
  { key: 'driver', label: 'Conductor' },
  { key: 'vehicle', label: 'Vehículo' },
  { key: 'permits', label: 'Habilitaciones' },
]

export interface DocumentDefinition {
  key: DocumentType
  section: SectionKey
  label: string
  icon: LucideIcon
  hint: string
  files: FileSlot[]
  expirationPath?: string
  /** Set for the vehicle gallery, which stores a list of URLs instead of single files. */
  gallery?: { path: string; maxFiles: number }
}

function withExpiration(
  section: SectionKey,
  key: DocumentType,
  field: string,
  label: string,
  icon: LucideIcon,
  frames: FrameId[] = ['page', 'card']
): DocumentDefinition {
  return {
    key,
    section,
    label,
    icon,
    hint: 'Sube el documento e indica cuándo vence.',
    files: [{ type: key, path: `${field}.url`, label: 'Documento', frames }],
    expirationPath: `${field}.expirationDate`,
  }
}

/** Every document a carrier has to provide, in the order the form asks for them. Sections stay together. */
export const DOCUMENTS: DocumentDefinition[] = [
  {
    key: DOCUMENT_TYPES.PHOTO,
    section: 'driver',
    label: 'Foto de perfil',
    icon: CircleUserRound,
    hint: 'Una foto de frente, con buena luz y sin gorra.',
    files: [{ type: DOCUMENT_TYPES.PHOTO, path: 'photoUrl', label: 'Foto', frames: ['face'] }],
  },
  {
    key: DOCUMENT_TYPES.ID_FRONT,
    section: 'driver',
    label: 'DNI',
    icon: IdCard,
    hint: 'Sube el frente y el dorso. Los datos tienen que leerse bien.',
    files: [
      { type: DOCUMENT_TYPES.ID_FRONT, path: 'idDocument.frontUrl', label: 'Frente', frames: ['card'] },
      { type: DOCUMENT_TYPES.ID_BACK, path: 'idDocument.backUrl', label: 'Dorso', frames: ['card'] },
    ],
  },
  {
    key: DOCUMENT_TYPES.DRIVER_LICENSE,
    section: 'driver',
    label: 'Registro de conducir',
    icon: CarFront,
    hint: 'Sube el frente y el dorso, e indica cuándo vence.',
    files: [
      { type: DOCUMENT_TYPES.DRIVER_LICENSE, path: 'driverLicense.url', label: 'Frente', frames: ['card'] },
      { type: DOCUMENT_TYPES.DRIVER_LICENSE_BACK, path: 'driverLicense.backUrl', label: 'Dorso', frames: ['card'] },
    ],
    expirationPath: 'driverLicense.expirationDate',
  },
  {
    key: DOCUMENT_TYPES.VEHICLE_REGISTRATION,
    section: 'vehicle',
    label: 'Cédula verde',
    icon: FileText,
    hint: 'Sube el frente y el dorso de la cédula del vehículo.',
    files: [
      { type: DOCUMENT_TYPES.VEHICLE_REGISTRATION, path: 'vehicleRegistration.url', label: 'Frente', frames: ['card'] },
      { type: DOCUMENT_TYPES.VEHICLE_REGISTRATION_BACK, path: 'vehicleRegistration.backUrl', label: 'Dorso', frames: ['card'] },
    ],
  },
  withExpiration('vehicle', DOCUMENT_TYPES.VEHICLE_INSPECTION, 'vehicleInspection', 'VTV', ClipboardCheck),
  withExpiration('vehicle', DOCUMENT_TYPES.INSURANCE_POLICY, 'insurancePolicy', 'Póliza de seguro', ShieldCheck),
  {
    key: DOCUMENT_TYPES.VEHICLE,
    section: 'vehicle',
    label: 'Fotos del vehículo',
    icon: Truck,
    hint: 'Sube al menos una foto. Ideal: frente, costado y parte trasera.',
    files: [],
    gallery: { path: 'vehicleImages.urls', maxFiles: 5 },
  },
  withExpiration('permits', DOCUMENT_TYPES.SENASA, 'senasa', 'SENASA', Sprout),
  withExpiration('permits', DOCUMENT_TYPES.HEALTH_CARD, 'healthCard', 'Libreta sanitaria', HeartPulse, ['card', 'page']),
  withExpiration('permits', DOCUMENT_TYPES.MUNICIPAL_PERMIT, 'municipalPermit', 'Habilitación municipal', Landmark),
  withExpiration('permits', DOCUMENT_TYPES.DISINFECTION_CERT, 'disinfectionCert', 'Certificado de desinfección', SprayCan),
]

export const DOCUMENT_ICONS: Record<string, LucideIcon> = Object.fromEntries(
  DOCUMENTS.map(({ key, icon }) => [key, icon])
)
