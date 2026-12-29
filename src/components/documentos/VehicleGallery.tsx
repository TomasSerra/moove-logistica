import { Suspense, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Truck } from '@/components/brand/Truck'
import { CaptureDialog } from '@/components/captura'
import { PhotoViewer } from '@/components/captura/PhotoViewer'
import { ACCEPT_IMAGES } from '@/config/constants'
import { cn } from '@/lib/utils'
import type { SaveState } from '@/hooks/useDocumentAutosave'
import { CaptureButtons } from './CaptureButtons'
import { SaveError, SavedLabel } from './FileSlotField'

interface VehicleGalleryProps {
  urls: string[]
  maxFiles: number
  state: SaveState
  onAdd: (files: File[]) => void
  onRemove: (url: string) => void
  onReject: (message: string) => void
}

export function VehicleGallery({ urls, maxFiles, state, onAdd, onRemove, onReject }: VehicleGalleryProps) {
  const uploading = state.status === 'uploading'
  const busy = uploading || state.status === 'saving'

  const [capture, setCapture] = useState<{ file?: File } | null>(null)
  const [viewing, setViewing] = useState<number | null>(null)

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    accept: ACCEPT_IMAGES,
    noClick: true,
    noKeyboard: true,
    disabled: busy || urls.length >= maxFiles || !!capture,
    onDrop: (files, rejections) => {
      if (files.length === 0) {
        if (rejections.length > 0) onReject('Ese formato no sirve. Usa fotos JPG, PNG o WebP.')
        return
      }
      if (rejections.length > 0) {
        toast.error(rejections.length === 1 ? 'Una foto quedó afuera' : `${rejections.length} fotos quedaron afuera`, {
          description: 'Su formato no sirve. Usa JPG, PNG o WebP.',
        })
      }
      // One photo can be framed; several go up as they are, without asking one by one.
      if (files.length === 1) setCapture({ file: files[0] })
      else onAdd(files)
    },
  })

  return (
    <div {...getRootProps()}>
      <input {...getInputProps()} aria-label="Fotos del vehículo" />
      <div className="mb-3 flex min-h-6 items-center justify-between gap-3 text-sm">
        {urls.length > 0 ? <SavedLabel state={state} /> : <span />}
        <span className="tabular-nums text-muted-foreground">
          {urls.length} de {maxFiles} fotos
        </span>
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {urls.map((url, index) => (
          <li key={url} className="relative aspect-[4/3] animate-rise overflow-hidden rounded-2xl bg-secondary">
            <button
              type="button"
              onClick={() => setViewing(index)}
              aria-label={`Ver foto ${index + 1} del vehículo`}
              className="block size-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <img src={url} alt="" loading="lazy" className="size-full object-cover" />
            </button>
            <button
              type="button"
              disabled={busy}
              aria-label={`Eliminar foto ${index + 1} del vehículo`}
              title="Eliminar"
              onClick={() => onRemove(url)}
              className="absolute right-1.5 top-1.5 grid size-9 place-items-center rounded-full bg-black/60 text-white transition-[background-color,transform] after:absolute after:-inset-1 hover:bg-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-90 disabled:opacity-50"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </li>
        ))}

        {uploading ? (
          <li role="status" className="grid aspect-[4/3] place-items-center rounded-2xl border bg-card text-brand">
            <div className="flex flex-col items-center gap-2">
              <Truck driving road className="!w-16" />
              <span className="text-xs font-medium text-muted-foreground">Subiendo…</span>
            </div>
          </li>
        ) : (
          urls.length < maxFiles && (
            <li
              className={cn(
                'flex rounded-2xl border border-dashed border-input bg-secondary/40 transition-colors',
                urls.length % 2 === 0 && 'max-sm:col-span-full',
                urls.length === 0 && 'col-span-full',
                isDragActive && 'border-solid border-ring bg-primary/20'
              )}
            >
              <CaptureButtons
                name="fotos del vehículo"
                fileLabel={isDragActive ? 'Suelta las fotos' : 'Elegir fotos'}
                disabled={busy}
                onCamera={() => setCapture({})}
                onFile={open}
              />
            </li>
          )
        )}
      </ul>
      <SaveError state={state} />

      {viewing !== null && urls[viewing] && (
        <PhotoViewer
          title={`Vehículo, foto ${viewing + 1} de ${urls.length}`}
          url={urls[viewing]}
          onClose={() => setViewing(null)}
        />
      )}
      {capture && (
        <Suspense fallback={null}>
          <CaptureDialog
            title="Foto del vehículo"
            frames={['vehicle']}
            file={capture.file}
            onDone={(file) => {
              setCapture(null)
              onAdd([file])
            }}
            onClose={() => setCapture(null)}
          />
        </Suspense>
      )}
    </div>
  )
}
