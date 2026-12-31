import { FileDown, LoaderCircle } from 'lucide-react'
import { CARRIER_PDF_GROUPS, type CarrierPdfGroup } from '@/lib/carrier-pdf-options'
import { CarrierSelectionDialog } from './CarrierSelectionDialog'

interface Props {
  isGenerating: boolean
  onClose: () => void
  onDownload: (groups: CarrierPdfGroup[]) => void
}

export function CarrierPdfDialog({ isGenerating, onClose, onDownload }: Props) {
  return (
    <CarrierSelectionDialog
      title="Descargar ficha en PDF"
      description="Elige qué incluir. El nombre del transportista siempre aparece."
      options={CARRIER_PDF_GROUPS}
      busy={isGenerating}
      action={isGenerating ? <><LoaderCircle className="animate-spin" /> Generando…</> : <><FileDown /> Descargar PDF</>}
      onClose={onClose}
      onConfirm={onDownload}
    />
  )
}
