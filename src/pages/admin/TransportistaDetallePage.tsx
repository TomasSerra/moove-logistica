import { useState, type ComponentProps, type ComponentType, type ReactNode } from 'react'
import { Send, FileDown, IdCard, Phone, UserX } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { CarrierPdfDialog } from '@/components/transportista/CarrierPdfDialog'
import { TransportistaActionsMenu } from '@/components/transportista/TransportistaActionsMenu'
import { CarrierStatusBadge } from '@/components/common/CarrierStatusBadge'
import { LoadError } from '@/components/common/LoadError'
import { BackLink } from '@/components/common/PageHeader'
import { PersonAvatar } from '@/components/common/PersonAvatar'
import { PhoneInput } from '@/components/common/PhoneInput'
import { ListSkeleton, Skeleton } from '@/components/common/Skeleton'
import { StateMessage } from '@/components/common/StateMessage'
import { DocumentDialog } from '@/components/documentos/DocumentDialog'
import { DocumentRow } from '@/components/documentos/DocumentRow'
import { SaveError, SavedLabel } from '@/components/documentos/FileSlotField'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ROUTES } from '@/config/constants'
import { DOCUMENTS, SECTIONS } from '@/config/documents'
import { useCarrierPdf } from '@/hooks/useCarrierPdf'
import { useConfiguration } from '@/hooks/useConfiguracion'
import { CarrierFormDialog } from '@/components/transportista/CarrierFormDialog'
import { useDocumentAutosave, type DocumentAutosave } from '@/hooks/useDocumentAutosave'
import { useTransportista } from '@/hooks/useTransportistas'
import { formatDate } from '@/lib/date-utils'
import { isDocumentComplete, normalizeIdNumber } from '@/lib/documents'
import { getIdNumberError } from '@/lib/id-number'
import { getPhoneError } from '@/lib/phone'
import type { Transportista } from '@/types/transportista'

const TIMESTAMP_FORMAT = "d 'de' MMMM 'de' yyyy, HH:mm"

export function TransportistaDetallePage() {
  const { id } = useParams<{ id: string }>()
  const { data: transportista, isLoading, isError, refetch } = useTransportista(id)

  return (
    <div>
      <BackLink to={ROUTES.ADMIN_TRANSPORTISTAS} label="Transportistas" />
      {isLoading ? (
        <div className="space-y-6">
          <Skeleton className="h-36 rounded-3xl" />
          <ListSkeleton rows={4} />
        </div>
      ) : transportista ? (
        <CarrierDetail key={transportista.id} transportista={transportista} />
      ) : isError ? (
        <LoadError onRetry={() => void refetch()} />
      ) : (
        <StateMessage
          icon={UserX}
          hue={4}
          title="No encontramos este transportista"
          description="Puede que lo hayan eliminado o que el link esté incompleto."
        >
          <Button asChild variant="secondary">
            <Link to={ROUTES.ADMIN_TRANSPORTISTAS} viewTransition>
              Ver transportistas
            </Link>
          </Button>
        </StateMessage>
      )}
    </div>
  )
}

function CarrierDetail({ transportista }: { transportista: Transportista }) {
  const autosave = useDocumentAutosave(transportista)
  const { data: config } = useConfiguration()
  const [formLink, setFormLink] = useState<string | null>(null)
  const { isGenerating, downloadCarrierPdf } = useCarrierPdf()
  const [pdfOpen, setPdfOpen] = useState(false)

  // In the address, so an expiration links straight to its document and "back" closes it.
  const [searchParams, setSearchParams] = useSearchParams()
  const opened = DOCUMENTS.find(({ key }) => key === searchParams.get('doc'))

  const countComplete = (documents: typeof DOCUMENTS) =>
    documents.filter((definition) => isDocumentComplete(definition, autosave.read)).length
  const complete = countComplete(DOCUMENTS)
  const photoUrl = autosave.read('photoUrl') as string | undefined
  const phone = autosave.read('phone') as string | undefined

  return (
    <div className="space-y-6">
      <Card className="animate-rise p-5 sm:p-7">
        <div className="flex items-start gap-4 sm:gap-6">
          <PersonAvatar person={{ ...transportista, photoUrl }} className="size-16 text-xl sm:size-24 sm:text-3xl" />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
              {transportista.firstName} {transportista.lastName}
            </h1>
            <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5 tabular-nums">
                <IdCard className="size-4" aria-hidden="true" />
                <span className="sr-only">DNI</span>
                {autosave.read('idDocument.number') as string}
              </span>
              {phone && (
                <a
                  href={`tel:+54${phone}`}
                  className="relative flex items-center gap-1.5 rounded tabular-nums underline-offset-4 after:absolute after:-inset-x-2 after:-inset-y-3 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Phone className="size-4" aria-hidden="true" />
                  +54 {phone}
                </a>
              )}
            </p>
            <div className="mt-3">
              <CarrierStatusBadge transportista={transportista} />
            </div>
          </div>
          <div className="-mr-2 -mt-2">
            <TransportistaActionsMenu transportista={transportista} />
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-4 border-t border-border/60 pt-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="xl:w-72">
            <p className="mb-2 text-sm text-muted-foreground">
              <span className="font-semibold tabular-nums text-foreground">
                {complete} de {DOCUMENTS.length}
              </span>{' '}
              documentos completos
            </p>
            <progress className="road-progress" value={complete} max={DOCUMENTS.length} aria-label="Documentos completos" />
          </div>
          <div className="flex gap-2 max-sm:[&>*]:flex-1 max-sm:[&>*]:px-3">
            <Button variant="secondary" onClick={() => setPdfOpen(true)}>
              <FileDown />
              Descargar PDF
            </Button>
            <Button onClick={() => setFormLink(transportista.uniqueLink)}>
              <Send />
              Enviar formulario
            </Button>
          </div>
        </div>
      </Card>

      {formLink && <CarrierFormDialog uniqueLink={formLink} onClose={() => setFormLink(null)} />}

      {pdfOpen && (
        <CarrierPdfDialog
          isGenerating={isGenerating}
          onClose={() => setPdfOpen(false)}
          onDownload={async (groups) => {
            if (await downloadCarrierPdf(autosave.current, groups)) setPdfOpen(false)
          }}
        />
      )}

      <Tabs defaultValue="documentos">
        <TabsList>
          <TabsTrigger value="documentos">Documentos</TabsTrigger>
          <TabsTrigger value="datos">Datos</TabsTrigger>
        </TabsList>

        <TabsContent value="documentos" className="space-y-7">
          {SECTIONS.map(({ key, label }) => {
            const documents = DOCUMENTS.filter(({ section }) => section === key)
            return (
              <section key={key} aria-labelledby={`section-${key}`}>
                <div className="mb-3 flex items-baseline justify-between gap-3 px-1">
                  <h2 id={`section-${key}`} className="text-lg font-semibold tracking-tight">
                    {label}
                  </h2>
                  <p className="text-sm tabular-nums text-muted-foreground">
                    {countComplete(documents)} de {documents.length} completos
                  </p>
                </div>
                <Card className="overflow-hidden">
                  <ul className="divide-y divide-border/60">
                    {documents.map((definition) => (
                      <li key={definition.key}>
                        <DocumentRow
                          definition={definition}
                          autosave={autosave}
                          warningDays={config?.warningDays}
                          criticalDays={config?.criticalDays}
                          onOpen={() => setSearchParams({ doc: definition.key }, { preventScrollReset: true })}
                        />
                      </li>
                    ))}
                  </ul>
                </Card>
              </section>
            )
          })}
        </TabsContent>

        <TabsContent value="datos">
          <Card className="divide-y divide-border/60">
            <NumberField
              autosave={autosave}
              path="idDocument.number"
              label="DNI"
              note="El transportista lo usa para entrar a su formulario. Se guarda al salir del campo."
              input={IdNumberInput}
              getError={getIdNumberError}
            />
            <NumberField
              autosave={autosave}
              path="phone"
              label="Celular"
              note="Sin el 0 ni el 15. Se guarda al salir del campo."
              input={PhoneInput}
              getError={getPhoneError}
            />
            <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold">Link del formulario</h2>
                <p className="mt-0.5 break-all text-sm text-muted-foreground">
                  {window.location.origin}/form/{transportista.uniqueLink}
                </p>
              </div>
              <Button variant="secondary" className="shrink-0" onClick={() => setFormLink(transportista.uniqueLink)}>
                <Send />
                Enviar formulario
              </Button>
            </div>
            <dl className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
              <Detail term="Creado">{formatDate(transportista.createdAt, TIMESTAMP_FORMAT)}</Detail>
              <Detail term="Última actualización">{formatDate(transportista.updatedAt, TIMESTAMP_FORMAT)}</Detail>
            </dl>
            <p className="break-all px-5 py-3 text-xs text-muted-foreground sm:px-6">ID interno: {transportista.id}</p>
          </Card>
        </TabsContent>
      </Tabs>

      <DocumentDialog
        definition={opened}
        autosave={autosave}
        onClose={() => setSearchParams({}, { replace: true, preventScrollReset: true })}
      />
    </div>
  )
}

function Detail({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{term}</dt>
      <dd className="mt-0.5 font-medium">{children}</dd>
    </div>
  )
}

function IdNumberInput(props: ComponentProps<'input'>) {
  return <Input inputMode="numeric" autoComplete="off" className="tabular-nums" {...props} />
}

interface NumberFieldProps {
  autosave: DocumentAutosave
  path: string
  label: string
  note: string
  input: ComponentType<ComponentProps<'input'>>
  getError: (value: string) => string | null
}

/** Digits only. Saves when the field loses focus. */
function NumberField({ autosave, path, label, note, input: NumberInput, getError }: NumberFieldProps) {
  const id = path.replace('.', '-')
  const stored = (autosave.read(path) as string | undefined) ?? ''
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const state = autosave.stateOf(path)

  const commit = async () => {
    if (draft === null || draft === stored) return
    const problem = getError(draft)
    setError(problem)
    if (!problem) await autosave.saveValue(path, draft)
  }

  return (
    <div className="max-w-md p-5 sm:p-6">
      <div className="mb-2 flex min-h-5 items-center justify-between gap-3">
        <Label htmlFor={id} className="font-semibold">
          {label}
        </Label>
        {(state.status === 'saving' || state.status === 'saved') && (
          <span>
            <SavedLabel state={state} />
          </span>
        )}
      </div>
      <NumberInput
        id={id}
        value={draft ?? stored}
        aria-invalid={!!error}
        aria-describedby={`${id}-note`}
        onChange={(event) => {
          setDraft(normalizeIdNumber(event.target.value))
          setError(null)
        }}
        onBlur={() => void commit()}
        onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
      />
      <p
        id={`${id}-note`}
        role={error ? 'alert' : undefined}
        className={error ? 'mt-2 text-sm font-medium text-status-expired' : 'mt-2 text-sm text-muted-foreground'}
      >
        {error ?? note}
      </p>
      <SaveError state={state} />
    </div>
  )
}
