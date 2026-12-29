import { useState } from 'react'
import { toast } from 'sonner'
import type { Transportista } from '@/types/transportista'

export function useCarrierPdf() {
  const [isGenerating, setIsGenerating] = useState(false)

  const downloadCarrierPdf = async (transportista: Transportista) => {
    setIsGenerating(true)
    try {
      // Large library, only downloaded by whoever asks for a PDF.
      const { generateTransportistaPDF, downloadPDF } = await import('@/lib/pdf-generator')
      const { blob, failed } = await generateTransportistaPDF(transportista)
      downloadPDF(blob, `transportista_${transportista.idDocument.number}.pdf`)
      if (failed > 0) {
        toast.warning(failed === 1 ? 'Al PDF le falta un archivo' : `Al PDF le faltan ${failed} archivos`, {
          description: 'No pudimos descargarlos. Vuelve a intentarlo.',
        })
      } else toast.success('PDF descargado')
    } catch (error) {
      console.error('Error generating PDF:', error)
      toast.error('No pudimos generar el PDF. Vuelve a intentarlo.')
    } finally {
      setIsGenerating(false)
    }
  }

  return { isGenerating, downloadCarrierPdf }
}
