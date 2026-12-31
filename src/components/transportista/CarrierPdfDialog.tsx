import { useState } from 'react'
import { FileDown, LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { CARRIER_PDF_GROUPS, type CarrierPdfGroup } from '@/lib/carrier-pdf-options'

interface Props {
  isGenerating: boolean
  onClose: () => void
  onDownload: (groups: CarrierPdfGroup[]) => void
}

export function CarrierPdfDialog({ isGenerating, onClose, onDownload }: Props) {
  const [selected, setSelected] = useState<CarrierPdfGroup[]>(() => CARRIER_PDF_GROUPS.filter(({ selected }) => selected).map(({ key }) => key))

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !isGenerating) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Descargar ficha en PDF</DialogTitle>
          <DialogDescription>Elige qué incluir. El nombre del transportista siempre aparece.</DialogDescription>
        </DialogHeader>
        <div className="divide-y divide-border rounded-xl border">
          {CARRIER_PDF_GROUPS.map(({ key, label }) => (
            <Label key={key} htmlFor={`pdf-${key}`} className="flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2 font-medium">
              <Checkbox
                id={`pdf-${key}`}
                checked={selected.includes(key)}
                disabled={isGenerating}
                onCheckedChange={(checked) => setSelected((current) => checked === true ? [...current, key] : current.filter((group) => group !== key))}
              />
              {label}
            </Label>
          ))}
        </div>
        <DialogFooter>
          <Button type="button" variant="secondary" disabled={isGenerating} onClick={onClose}>Cancelar</Button>
          <Button type="button" disabled={isGenerating} onClick={() => onDownload(selected)}>
            {isGenerating ? <LoaderCircle className="animate-spin" /> : <FileDown />}
            {isGenerating ? 'Generando…' : 'Descargar PDF'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
