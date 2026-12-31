import { ChevronRight, CircleDashed, FileText, TriangleAlert } from 'lucide-react'
import { ExpirationBadge } from '@/components/common/ExpirationBadge'
import { IconTile } from '@/components/common/IconTile'
import { Badge } from '@/components/ui/badge'
import { VEHICLE_PHOTO_SLOTS } from '@/config/vehicles'
import type { DocumentDefinition } from '@/config/documents'
import type { DocumentAutosave } from '@/hooks/useDocumentAutosave'
import { formatDate } from '@/lib/date-utils'
import { getDocumentStatus, getExpiration, getMissingParts, isImageUrl } from '@/lib/documents'

interface DocumentRowProps {
  definition: DocumentDefinition
  autosave: DocumentAutosave
  warningDays?: number
  criticalDays?: number
  onOpen: () => void
}

export function DocumentRow({ definition, autosave, warningDays, criticalDays, onOpen }: DocumentRowProps) {
  const { label, icon, files, gallery } = definition
  const { read } = autosave
  const paths = gallery ? [...VEHICLE_PHOTO_SLOTS.map(({ path }) => path), gallery.path] : [...files.map(({ path }) => path), definition.expirationPath ?? '']
  const states = paths.map((path) => autosave.stateOf(path).status)

  const labeledPhotos = VEHICLE_PHOTO_SLOTS.map(({ path }) => read(path) as string | undefined).filter(Boolean)
  const galleryUrls = gallery ? [...labeledPhotos, ...((read(gallery.path) as string[] | undefined) ?? [])] : []
  const urls = gallery ? galleryUrls : files.map(({ path }) => read(path) as string | undefined)
  const preview = urls.find(Boolean)
  const missing = getMissingParts(definition, read)
  const expiration = getExpiration(definition, read)
  const status = getDocumentStatus(definition, read, warningDays, criticalDays)

  const detail = () => {
    if (states.includes('uploading')) return 'Subiendo…'
    if (missing.length > 0) return `Falta: ${missing.join(', ')}`
    if (expiration) return `${status === 'expired' ? 'Venció' : 'Vence'} el ${formatDate(expiration)}`
    if (gallery) return galleryUrls.length === 1 ? '1 foto' : `${galleryUrls.length} fotos`
    return files.length > 1 ? 'Frente y dorso' : 'Cargada'
  }

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={onOpen}
      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:gap-4 sm:px-5"
    >
      {!preview ? (
        <span className="grid h-12 w-[4.5rem] shrink-0 place-items-center rounded-lg border border-dashed border-input">
          <IconTile icon={icon} size="sm" variant="flat" className="bg-transparent" />
        </span>
      ) : gallery || isImageUrl(preview) ? (
        <img src={preview} alt="" loading="lazy" className="h-12 w-[4.5rem] shrink-0 rounded-lg bg-secondary object-cover" />
      ) : (
        <span className="grid h-12 w-[4.5rem] shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground">
          <FileText className="size-5" aria-hidden="true" />
        </span>
      )}

      <span className="min-w-0 flex-1">
        <span className="block font-semibold leading-snug">{label}</span>
        <span className="block text-sm text-muted-foreground">{detail()}</span>
      </span>

      <span className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center">
        {states.includes('error') && (
          <Badge variant="danger">
            <TriangleAlert aria-hidden="true" />
            Sin guardar
          </Badge>
        )}
        {missing.length > 0 && (
          <Badge variant="secondary">
            <CircleDashed aria-hidden="true" />
            Incompleto
          </Badge>
        )}
        {status && <ExpirationBadge status={status} />}
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </button>
  )
}
