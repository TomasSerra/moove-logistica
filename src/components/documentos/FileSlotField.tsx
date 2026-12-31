import { Suspense, useState } from 'react'
import { useDropzone, type FileRejection } from 'react-dropzone'
import { Check, Eye, FileText, LoaderCircle, RefreshCw, RotateCw, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Truck } from '@/components/brand/Truck'
import { CaptureDialog } from '@/components/captura'
import { PhotoViewer } from '@/components/captura/PhotoViewer'
import { Button } from '@/components/ui/button'
import { ACCEPT_IMAGES } from '@/config/constants'
import type { FileSlot } from '@/config/documents'
import type { SaveState } from '@/hooks/useDocumentAutosave'
import { isImageUrl } from '@/lib/documents'
import { FRAMES } from '@/lib/image-frame'
import { cn } from '@/lib/utils'
import { CaptureSourceButton } from './CaptureSourceButton'
import { CaptureButtons } from './CaptureButtons'

const ACCEPT_ALL = { ...ACCEPT_IMAGES, 'application/pdf': ['.pdf'] }

const SIDES = ['Frente', 'Dorso']

interface FileSlotFieldProps {
  slot: FileSlot
  /** Name of the document the file belongs to. */
  document: string
  url?: string
  previewIsImage?: boolean
  sourceSheet?: boolean
  disabled?: boolean
  state: SaveState
  onSelect: (file: File) => void
  onReject: (message: string) => void
  /** Downloads the stored photo so it can be framed again. Without it, that option is hidden. */
  onLoad?: () => Promise<File>
}

export function FileSlotField({ slot, document, url, previewIsImage, sourceSheet, disabled, state, onSelect, onReject, onLoad }: FileSlotFieldProps) {
  const { label, frames } = slot
  // Documents with a single file do not need to say which one it is.
  const name = (SIDES.includes(label) || slot.type === 'vehicle') ? `${document}, ${label.toLowerCase()}` : document
  const allowPdf = !slot.imageOnly && frames[0] !== 'face'
  const uploading = state.status === 'uploading'
  const busy = disabled || uploading || state.status === 'saving'
  const [capture, setCapture] = useState<{ file?: File } | null>(null)
  const [viewing, setViewing] = useState(false)

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    accept: allowPdf ? ACCEPT_ALL : ACCEPT_IMAGES,
    multiple: false,
    noClick: true,
    noKeyboard: true,
    disabled: busy || !!capture,
    onDropAccepted: ([file]) => (file.type === 'application/pdf' ? onSelect(file) : setCapture({ file })),
    onDropRejected: (rejections: FileRejection[]) =>
      onReject(
        rejections[0]?.errors[0]?.code === 'too-many-files'
          ? 'Elige un solo archivo.'
          : `Ese formato no sirve. Usa ${allowPdf ? 'una foto (JPG, PNG o WebP) o un PDF' : 'JPG, PNG o WebP'}.`
      ),
  })

  const isImage = !!url && (previewIsImage ?? isImageUrl(url))

  const adjustStored = async () => {
    setViewing(false)
    const loading = toast.loading('Abriendo la foto…')
    try {
      setCapture({ file: await onLoad!() })
      toast.dismiss(loading)
    } catch (error) {
      console.error('Error loading the stored photo:', error)
      toast.error('No pudimos abrir la foto para ajustarla', { id: loading, description: 'Puedes reemplazarla por una nueva.' })
    }
  }

  return (
    <div {...getRootProps()} className="flex min-w-0 flex-col">
      <input {...getInputProps()} aria-label={name} />
      <span className="mb-2 text-sm font-semibold">{label}</span>

      <div
        className={cn(
          'relative flex flex-col overflow-hidden rounded-2xl border transition-colors duration-200',
          url || uploading ? 'border-border bg-card' : 'border-dashed border-input bg-secondary/40',
          isDragActive && 'border-solid border-ring bg-primary/20',
          state.status === 'error' && 'border-status-expired/60'
        )}
      >
        {uploading ? (
          <div role="status" className="grid min-h-36 place-items-center p-6 text-brand">
            <div className="flex flex-col items-center gap-3">
              <Truck driving road className="!w-24" />
              <span className="text-sm font-medium text-muted-foreground">Subiendo…</span>
            </div>
          </div>
        ) : url ? (
          <>
            {isImage ? (
              <button
                type="button"
                aria-label={`Ver ${name}`}
                onClick={() => setViewing(true)}
                style={{ aspectRatio: FRAMES[frames[0]].ratio }}
                className="mx-auto max-h-72 w-full bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <img src={url} alt="" className="size-full object-contain" />
              </button>
            ) : (
              <div className="grid h-36 place-items-center bg-secondary/60 text-muted-foreground">
                <span className="flex flex-col items-center gap-2 text-sm font-medium">
                  <FileText className="size-10" strokeWidth={1.5} aria-hidden="true" />
                  Archivo PDF
                </span>
              </div>
            )}
            <div className="flex items-center gap-1 border-t border-border/70 p-1.5 pl-3">
              {previewIsImage !== undefined ? <span className="flex-1 text-sm font-medium">Lista para guardar</span> : <SavedLabel state={state} />}
              {!isImage && (
                <Button asChild variant="ghost" size="icon">
                  <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Ver ${name}`} title="Ver">
                    <Eye />
                  </a>
                </Button>
              )}
              {sourceSheet ? (
                <CaptureSourceButton compact name={name} allowPdf={allowPdf} disabled={busy} onCamera={() => setCapture({})} onFile={open} />
              ) : <Button
                type="button"
                variant="ghost"
                size="sm"
                className="px-3"
                aria-label={`Reemplazar ${name}`}
                disabled={busy}
                onClick={() => (window.matchMedia('(pointer: coarse)').matches ? setCapture({}) : open())}
              >
                <RefreshCw />
                Reemplazar
              </Button>}
            </div>
          </>
        ) : (
          <>
            {sourceSheet ? (
              <CaptureSourceButton name={name} allowPdf={allowPdf} disabled={busy} onCamera={() => setCapture({})} onFile={open} />
            ) : <CaptureButtons name={name} disabled={busy} onCamera={() => setCapture({})} onFile={open} />}
            <p className="px-3 pb-3 text-center text-xs text-muted-foreground">
              {isDragActive ? 'Suelta el archivo aquí' : `${allowPdf ? 'Foto o PDF' : 'JPG, PNG o WebP'}, hasta 10 MB`}
            </p>
          </>
        )}
      </div>

      <SaveError state={state} />

      {viewing && url && (
        <PhotoViewer
          title={name}
          url={url}
          onAdjust={onLoad && !busy ? () => void adjustStored() : undefined}
          onClose={() => setViewing(false)}
        />
      )}
      {capture && (
        <Suspense fallback={null}>
          <CaptureDialog
            title={name}
            frames={frames}
            file={capture.file}
            allowPdf={allowPdf}
            onDone={(file) => {
              setCapture(null)
              onSelect(file)
            }}
            onClose={() => setCapture(null)}
          />
        </Suspense>
      )}
    </div>
  )
}

export function SavedLabel({ state }: { state: SaveState }) {
  return (
    <span role="status" className="flex min-w-0 flex-1 items-center gap-1.5 text-sm font-medium">
      {state.status === 'saving' ? (
        <>
          <LoaderCircle className="size-4 animate-spin text-muted-foreground" aria-hidden="true" />
          Guardando…
        </>
      ) : state.status === 'error' ? null : (
        <span className="flex items-center gap-1.5 text-status-valid">
          <Check className="size-4" strokeWidth={3} aria-hidden="true" />
          {state.status === 'saved' ? 'Guardado' : 'Cargado'}
        </span>
      )}
    </span>
  )
}

export function SaveError({ state }: { state: SaveState }) {
  if (state.status !== 'error') return null
  return (
    <div role="alert" className="mt-2 flex items-center gap-2 text-sm font-medium text-status-expired">
      <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
      <span className="flex-1">{state.error}</span>
      {state.retry && (
        <Button type="button" variant="outline" size="sm" onClick={() => void state.retry?.()}>
          <RotateCw />
          Reintentar
        </Button>
      )}
    </div>
  )
}
