import { Crop, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FullscreenDialog } from './FullscreenDialog'
import { onBlack } from './styles'

interface PhotoViewerProps {
  title: string
  url: string
  onAdjust?: () => void
  onClose: () => void
}

export function PhotoViewer({ title, url, onAdjust, onClose }: PhotoViewerProps) {
  return (
    <FullscreenDialog
      title={title}
      onClose={onClose}
      footer={
        <div className="flex flex-wrap justify-center gap-2">
          <Button asChild variant="ghost" className={onBlack}>
            <a href={url} target="_blank" rel="noopener noreferrer">
              <ExternalLink />
              Abrir original
            </a>
          </Button>
          {onAdjust && (
            <Button type="button" variant="ghost" className={onBlack} onClick={onAdjust}>
              <Crop />
              Ajustar encuadre
            </Button>
          )}
        </div>
      }
    >
      <img src={url} alt={title} className="absolute inset-0 size-full object-contain p-2" />
    </FullscreenDialog>
  )
}
