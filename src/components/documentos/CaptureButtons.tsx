import { Camera, FolderOpen } from 'lucide-react'
import { cn } from '@/lib/utils'

interface CaptureButtonsProps {
  cameraLabel?: string
  fileLabel?: string
  /** Accessible name of what is being uploaded, for example "DNI, frente". */
  name: string
  disabled?: boolean
  onCamera: () => void
  onFile: () => void
}

/** Phones lead with the camera; computers lead with the file. */
export function CaptureButtons({
  cameraLabel = 'Sacar foto',
  fileLabel = 'Elegir archivo',
  name,
  disabled,
  onCamera,
  onFile,
}: CaptureButtonsProps) {
  const option =
    'group flex min-h-28 flex-1 flex-col items-center justify-center gap-2.5 rounded-xl p-3 text-center text-sm font-semibold transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-50'
  const main = 'tile-3d'
  const quiet = 'grid place-items-center bg-secondary'
  const tile = 'size-11 rounded-2xl transition-transform duration-200 ease-out group-active:scale-95'

  return (
    <div className="flex flex-1">
      <button type="button" disabled={disabled} aria-label={`${cameraLabel}: ${name}`} onClick={onCamera} className={cn(option, 'order-last coarse:order-first')}>
        <span className={cn(tile, 'hidden coarse:inline-grid', main)}>
          <Camera className="size-5" aria-hidden="true" />
        </span>
        <span className={cn(tile, 'coarse:hidden', quiet)}>
          <Camera className="size-5" aria-hidden="true" />
        </span>
        {cameraLabel}
      </button>
      <button type="button" disabled={disabled} aria-label={`${fileLabel}: ${name}`} onClick={onFile} className={option}>
        <span className={cn(tile, 'coarse:hidden', main)}>
          <FolderOpen className="size-5" aria-hidden="true" />
        </span>
        <span className={cn(tile, 'hidden coarse:grid', 'place-items-center bg-secondary')}>
          <FolderOpen className="size-5" aria-hidden="true" />
        </span>
        {fileLabel}
      </button>
    </div>
  )
}
