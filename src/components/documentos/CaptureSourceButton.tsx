import { useState } from 'react'
import { ImagePlus, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { CaptureButtons } from './CaptureButtons'

interface CaptureSourceButtonProps {
  name: string
  allowPdf: boolean
  compact?: boolean
  disabled?: boolean
  onCamera: () => void
  onFile: () => void
}

export function CaptureSourceButton({ name, allowPdf, compact, disabled, onCamera, onFile }: CaptureSourceButtonProps) {
  const [open, setOpen] = useState(false)
  const choose = (action: () => void) => {
    setOpen(false)
    action()
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <div className={compact ? undefined : 'p-3'}>
        <DialogTrigger asChild>
          <Button
            type="button"
            variant={compact ? 'ghost' : 'secondary'}
            size={compact ? 'sm' : 'lg'}
            className={compact ? 'px-3' : 'w-full'}
            aria-label={`${compact ? 'Reemplazar' : 'Agregar imágenes'}: ${name}`}
            disabled={disabled}
          >
            {compact ? <RefreshCw /> : <ImagePlus />}
            {compact ? 'Reemplazar' : 'Agregar imágenes'}
          </Button>
        </DialogTrigger>
      </div>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{compact ? 'Reemplazar archivo' : 'Agregar imágenes'}</DialogTitle>
          <DialogDescription>{name}</DialogDescription>
        </DialogHeader>
        <CaptureButtons
          name={name}
          fileLabel={allowPdf ? 'Galería o archivo PDF' : 'Elegir de la galería'}
          onCamera={() => choose(onCamera)}
          onFile={() => choose(onFile)}
        />
      </DialogContent>
    </Dialog>
  )
}
