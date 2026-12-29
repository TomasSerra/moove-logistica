import { BadgeCheck, CircleOff, Hourglass } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  getTransportistaStatus,
  getTransportistaStatusLabel,
  getTransportistaStatusVariant,
} from '@/lib/utils'
import type { Transportista } from '@/types/transportista'

const ICONS = { habilitado: BadgeCheck, activo: Hourglass, inactivo: CircleOff }

export function CarrierStatusBadge({ transportista }: { transportista: Transportista }) {
  const status = getTransportistaStatus(transportista)
  const Icon = ICONS[status]
  return (
    <Badge variant={getTransportistaStatusVariant(status)}>
      <Icon aria-hidden="true" />
      {getTransportistaStatusLabel(status)}
    </Badge>
  )
}
