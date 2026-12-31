import { useState } from 'react'
import { Send } from 'lucide-react'
import { toast } from 'sonner'
import { OPTIONAL_FORM_DOCUMENTS } from '@/lib/carrier-form'
import type { DocumentType } from '@/types/transportista'
import { CarrierSelectionDialog } from './CarrierSelectionDialog'

const options = OPTIONAL_FORM_DOCUMENTS.map(({ key, label }) => ({ key, label, selected: true }))

export function CarrierFormDialog({ uniqueLink, onClose }: { uniqueLink: string; onClose: () => void }) {
  const [sharing, setSharing] = useState(false)

  async function share(selected: DocumentType[], copyOnly = false) {
    const url = new URL(`/form/${uniqueLink}`, window.location.origin)
    url.searchParams.set('permisos', selected.join(','))
    const shareData = { title: 'Formulario de transportista', url: url.href }

    setSharing(true)
    try {
      if (!copyOnly && navigator.share && (navigator.canShare?.(shareData) ?? true)) {
        await navigator.share(shareData)
      } else {
        await navigator.clipboard.writeText(url.href)
        toast.success('Link copiado para compartir')
      }
      onClose()
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        toast.error(copyOnly ? 'No pudimos copiar el enlace' : 'No pudimos compartir el formulario', { description: url.href })
      }
    } finally {
      setSharing(false)
    }
  }

  return (
    <CarrierSelectionDialog
      title="Enviar formulario"
      description="Elige las habilitaciones a solicitar. Los datos y el resto de la documentación siempre se solicitan."
      options={options}
      busy={sharing}
      action={<><Send /> Enviar formulario</>}
      secondaryAction={{ label: 'Copiar enlace', onClick: (selected) => void share(selected, true) }}
      onClose={onClose}
      onConfirm={(selected) => void share(selected)}
    />
  )
}
