import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, ListChecks, LoaderCircle } from 'lucide-react'
import { IconTile } from '@/components/common/IconTile'
import { ExpirationField } from '@/components/documentos/ExpirationField'
import { FileSlotField } from '@/components/documentos/FileSlotField'
import { VehicleGallery } from '@/components/documentos/VehicleGallery'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { DocumentDefinition } from '@/config/documents'
import { useDocumentAutosave } from '@/hooks/useDocumentAutosave'
import { formatDate } from '@/lib/date-utils'
import {
  expirationToInput,
  findNextStep,
  getExpiration,
  isDocumentComplete,
  isPastDateInput,
  isValidDateInput,
  readPath,
} from '@/lib/documents'
import { formConnection } from '@/lib/firebase/form-session'
import { forgetReplaced, readReplaced, rememberReplaced } from '@/lib/renewals'
import type { Transportista } from '@/types/transportista'
import { DocumentList } from './DocumentList'
import { FormCenter, FormShell } from './FormShell'
import { TruckProgress } from './TruckProgress'

interface OutcomeActions {
  pending: number
  /** The record with everything saved so far. */
  transportista: Transportista
  review: () => void
}

interface DocumentWizardProps {
  transportista: Transportista
  documents: DocumentDefinition[]
  /** `renew` only counts what is replaced now; `complete` counts what is already loaded. */
  mode: 'complete' | 'renew'
  onExit?: (transportista: Transportista) => void
  renderDone: (actions: OutcomeActions) => ReactNode
  renderPaused: (actions: OutcomeActions) => ReactNode
}

export function DocumentWizard({ transportista, documents, mode, onExit, renderDone, renderPaused }: DocumentWizardProps) {
  const renewing = mode === 'renew'
  const autosave = useDocumentAutosave(transportista, formConnection)
  const [replacedBefore] = useState(() => (renewing ? readReplaced(transportista.id) : {}))
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [dateErrors, setDateErrors] = useState<Record<string, string>>({})
  const [skipped, setSkipped] = useState<ReadonlySet<string>>(new Set())
  const [listOpen, setListOpen] = useState(false)
  const [advancing, setAdvancing] = useState(false)

  const isStored = (path: string): boolean => {
    if (!renewing) return !!autosave.read(path)
    return autosave.wasSaved(path) || (!!replacedBefore[path] && replacedBefore[path] === readPath(transportista, path))
  }

  const isDone = (definition: DocumentDefinition): boolean =>
    renewing
      ? definition.files.every(({ path }) => isStored(path)) && autosave.wasSaved(definition.expirationPath!)
      : isDocumentComplete(definition, autosave.read)

  const [index, setIndex] = useState(() => Math.max(0, documents.findIndex((definition) => !isDone(definition))))
  const [view, setView] = useState<'step' | 'done' | 'paused'>(() => (documents.every(isDone) ? 'done' : 'step'))

  const current = documents[index]
  const completed = documents.filter(isDone).length

  const headingRef = useRef<HTMLHeadingElement>(null)
  const isFirstRender = useRef(true)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    window.scrollTo({ top: 0 })
    headingRef.current?.focus({ preventScroll: true })
  }, [index, view])

  const { isBusy, isUploading } = autosave
  useEffect(() => {
    if (!isBusy) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isBusy])

  const savedDate = (definition: DocumentDefinition): string => {
    const path = definition.expirationPath
    if (!path || (renewing && !autosave.wasSaved(path))) return ''
    return expirationToInput(getExpiration(definition, autosave.read))
  }

  const dateValue = (definition: DocumentDefinition): string =>
    drafts[definition.expirationPath ?? ''] ?? savedDate(definition)

  /** Resolves to true when the date is stored, or was already. */
  const commitDate = async (definition: DocumentDefinition, justSaved?: string): Promise<boolean> => {
    const path = definition.expirationPath
    if (!path) return true
    if (!renewing && readPath(transportista, path)) return true

    const value = dateValue(definition)
    if (!value) return false
    if (!isValidDateInput(value)) {
      setDateErrors((errors) => ({ ...errors, [path]: 'Revisa el año de la fecha.' }))
      return false
    }
    if (renewing && isPastDateInput(value)) {
      setDateErrors((errors) => ({ ...errors, [path]: 'Esa fecha ya pasó. Indica el vencimiento del documento nuevo.' }))
      return false
    }
    if (value === savedDate(definition)) return true
    // A new date next to an old photo would mark an expired document as valid.
    if (renewing && !definition.files.every((file) => file.path === justSaved || isStored(file.path))) return false
    const saved = await autosave.saveDate(path, value)
    if (saved && renewing) forgetReplaced(transportista.id, definition.files.map((file) => file.path))
    return saved
  }

  // Uploads outlive the render that started them; the date to save is the latest one typed.
  const latestCommit = useRef(commitDate)
  useEffect(() => {
    latestCommit.current = commitDate
  })

  const goTo = (next: number) => {
    setIndex(next)
    setView('step')
    setListOpen(false)
  }

  const leaveTo = (next: number | 'done' | 'paused') => {
    if (typeof next === 'number') goTo(next)
    else setView(next)
  }

  const skipCurrent = () => {
    const nowSkipped = new Set(skipped).add(current.key)
    setSkipped(nowSkipped)
    leaveTo(findNextStep(documents, isDone, nowSkipped, index))
  }

  const handleNext = async () => {
    setAdvancing(true)
    const saved = await commitDate(current)
    setAdvancing(false)
    // Just saved, which this render does not know yet.
    if (saved) leaveTo(findNextStep(documents, (item) => item === current || isDone(item), skipped, index))
  }

  if (view !== 'step') {
    const actions = {
      pending: documents.length - completed,
      transportista: autosave.current,
      review: () => {
        setSkipped(new Set())
        goTo(Math.max(0, documents.findIndex((item) => !isDone(item))))
      },
    }
    if (view === 'done' && !renewing) return renderDone(actions)
    return (
      <FormShell>
        <FormCenter>{view === 'done' ? renderDone(actions) : renderPaused(actions)}</FormCenter>
      </FormShell>
    )
  }

  const { gallery, expirationPath } = current
  const existingExpiration = !renewing && getExpiration(current, (path) => readPath(transportista, path))
  const galleryUrls = gallery ? ((autosave.read(gallery.path) as string[] | undefined) ?? []) : []
  const paths = gallery ? [gallery.path] : current.files.map(({ path }) => path)
  const filesBusy = paths.some((path) => ['uploading', 'saving'].includes(autosave.stateOf(path).status))
  const filesReady = gallery ? galleryUrls.length > 0 : paths.every(isStored)
  const date = dateValue(current)
  const dateReady = !expirationPath || (isValidDateInput(date) && !(renewing && isPastDateInput(date)))
  const ready = filesReady && dateReady
  const isLast = documents.every((item) => item === current || isDone(item))
  const previousExpiration = renewing ? (readPath(transportista, expirationPath!) as Parameters<typeof formatDate>[0]) : null

  const dateNote = () => {
    if (!isValidDateInput(date)) return undefined
    if (renewing && !filesReady) return 'La guardamos apenas subas los archivos nuevos.'
    if (!renewing && isPastDateInput(date)) return 'Esa fecha ya pasó: el documento va a figurar como vencido.'
    return undefined
  }

  const list = (
    <DocumentList
      documents={documents}
      currentKey={current.key}
      isDone={isDone}
      disabled={isUploading}
      onSelect={goTo}
    />
  )

  return (
    <FormShell
      action={
        <Button variant="secondary" size="sm" className="lg:hidden" onClick={() => setListOpen(true)}>
          <ListChecks />
          Documentos
        </Button>
      }
    >
      <div className="mx-auto grid w-full max-w-5xl flex-1 gap-8 px-4 sm:px-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12">
        <aside className="hidden py-8 lg:block">
          <nav aria-label="Documentos" className="-ml-2">
            {list}
          </nav>
        </aside>

        <div className="flex min-w-0 flex-col">
          {onExit && (
            <Button type="button" variant="ghost" className="mt-4 self-start" disabled={isBusy || advancing} onClick={() => onExit(autosave.current)}>
              <ArrowLeft /> Volver al resumen
            </Button>
          )}
          <div className="pt-4 lg:pt-6">
            <TruckProgress completed={completed} total={documents.length} />
          </div>

          <section key={current.key} aria-labelledby="step-title" className="flex-1 animate-rise pb-8 pt-5">
            <div className="flex items-start gap-4">
              <IconTile icon={current.icon} />
              <div className="min-w-0">
                <h1
                  id="step-title"
                  ref={headingRef}
                  tabIndex={-1}
                  className="text-2xl font-bold leading-tight tracking-tight outline-none"
                >
                  {current.label}
                </h1>
                <p className="mt-1 text-muted-foreground">{current.hint}</p>
                {previousExpiration && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    Vencimiento anterior:{' '}
                    <span className="font-semibold text-foreground">{formatDate(previousExpiration)}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 space-y-6">
              {gallery ? (
                <VehicleGallery
                  urls={galleryUrls}
                  maxFiles={gallery.maxFiles}
                  state={autosave.stateOf(gallery.path)}
                  onAdd={(files) => void autosave.addImages(gallery.path, current.key, files, gallery.maxFiles)}
                  onRemove={(url) => void autosave.removeImage(gallery.path, url)}
                  onReject={(message) => autosave.fail(gallery.path, message)}
                />
              ) : (
                <div className={current.files.length > 1 ? 'grid gap-5 sm:grid-cols-2' : 'max-w-md'}>
                  {current.files.map((slot) => (
                    <FileSlotField
                      key={slot.path}
                      sourceSheet
                      slot={slot}
                      document={current.label}
                      url={isStored(slot.path) ? (autosave.read(slot.path) as string) : undefined}
                      state={autosave.stateOf(slot.path)}
                      onSelect={(file) =>
                        void autosave.saveFile(slot, file, (url) => {
                          if (!renewing) return
                          rememberReplaced(transportista.id, slot.path, url)
                          void latestCommit.current(current, slot.path)
                        })
                      }
                      onReject={(message) => autosave.fail(slot.path, message)}
                    />
                  ))}
                </div>
              )}

              {existingExpiration ? (
                <p className="text-sm text-muted-foreground">Vencimiento: {formatDate(existingExpiration)}</p>
              ) : expirationPath && (
                <ExpirationField
                  label={renewing ? 'Nueva fecha de vencimiento' : undefined}
                  value={date}
                  savedValue={savedDate(current)}
                  state={autosave.stateOf(expirationPath)}
                  error={dateErrors[expirationPath]}
                  note={dateNote()}
                  min={renewing ? formatDate(new Date(), 'yyyy-MM-dd') : undefined}
                  onChange={(value) => {
                    setDrafts((values) => ({ ...values, [expirationPath]: value }))
                    setDateErrors((errors) => ({ ...errors, [expirationPath]: '' }))
                  }}
                  onCommit={() => void commitDate(current)}
                />
              )}
            </div>
          </section>

          <div className="bar-glass sticky bottom-0 z-20 -mx-4 border-t border-border/60 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
            <div className="flex items-center gap-2">
              {index > 0 && (
                <Button
                  variant="secondary"
                  size="icon"
                  className="!size-[3.25rem] shrink-0"
                  aria-label="Documento anterior"
                  title="Anterior"
                  disabled={isUploading}
                  onClick={() => goTo(index - 1)}
                >
                  <ArrowLeft />
                </Button>
              )}
              {!ready && (
                <Button variant="ghost" size="lg" className="min-w-0 flex-1 px-1 text-sm sm:text-base" disabled={isUploading} onClick={skipCurrent}>
                  Completar después
                </Button>
              )}
              <Button
                size="lg"
                className={ready ? 'flex-1 lg:ml-auto lg:min-w-52 lg:flex-none' : 'px-5'}
                disabled={!ready || filesBusy || isUploading || advancing}
                onClick={() => void handleNext()}
              >
                {isLast ? 'Finalizar' : 'Siguiente'}
                {advancing ? <LoaderCircle className="animate-spin" /> : isLast ? <Check /> : <ArrowRight />}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={listOpen} onOpenChange={setListOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tus documentos</DialogTitle>
            <DialogDescription>Todo lo que subes queda guardado. Puedes completarlos en cualquier orden.</DialogDescription>
          </DialogHeader>
          <div className="-mx-2">{list}</div>
        </DialogContent>
      </Dialog>
    </FormShell>
  )
}
