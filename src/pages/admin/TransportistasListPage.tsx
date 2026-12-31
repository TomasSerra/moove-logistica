import { useMemo, useState } from 'react'
import { ChevronRight, Send, Plus, SearchX, UserPlus, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CarrierStatusBadge } from '@/components/common/CarrierStatusBadge'
import { LoadError } from '@/components/common/LoadError'
import { PageHeader } from '@/components/common/PageHeader'
import { PersonAvatar } from '@/components/common/PersonAvatar'
import { SearchField } from '@/components/common/SearchField'
import type { Segment } from '@/components/common/SegmentedControl'
import { ListSkeleton } from '@/components/common/Skeleton'
import { StateMessage } from '@/components/common/StateMessage'
import { StatusFilter } from '@/components/common/StatusFilter'
import { TransportistaActionsMenu } from '@/components/transportista/TransportistaActionsMenu'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ROUTES } from '@/config/constants'
import { DOCUMENTS } from '@/config/documents'
import { CarrierFormDialog } from '@/components/transportista/CarrierFormDialog'
import { useTransportistas } from '@/hooks/useTransportistas'
import { countCompleteDocuments } from '@/lib/documents'
import { getTransportistaStatus, type TransportistaStatus } from '@/lib/utils'
import type { Transportista } from '@/types/transportista'

type Filter = 'todos' | TransportistaStatus

export function TransportistasListPage() {
  const { data: transportistas, isLoading, refetch } = useTransportistas()
  const [formLink, setFormLink] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('todos')

  const segments = useMemo<Segment<Filter>[]>(() => {
    const count = (status: TransportistaStatus) =>
      transportistas?.filter((t) => getTransportistaStatus(t) === status).length
    return [
      { value: 'todos', label: 'Todos', count: transportistas?.length },
      { value: 'habilitado', label: 'Habilitados', count: count('habilitado') },
      { value: 'activo', label: 'Sin habilitar', count: count('activo') },
      { value: 'inactivo', label: 'Inactivos', count: count('inactivo') },
    ]
  }, [transportistas])

  const query = search.trim().toLowerCase()
  const visible = (transportistas ?? []).filter(
    (t) =>
      (filter === 'todos' || getTransportistaStatus(t) === filter) &&
      (`${t.firstName} ${t.lastName}`.toLowerCase().includes(query) || t.idDocument.number.includes(query))
  )

  const sendButton = (t: Transportista) => (
    <Button
      variant="ghost"
      size="sm"
      aria-label={`Enviar formulario a ${t.firstName} ${t.lastName}`}
      onClick={() => setFormLink(t.uniqueLink)}
    >
      <Send />
      <span className="md:max-xl:hidden">Enviar formulario</span>
    </Button>
  )

  return (
    <div className="space-y-6">
      {formLink && <CarrierFormDialog uniqueLink={formLink} onClose={() => setFormLink(null)} />}
      <PageHeader title="Transportistas" description="Sus datos, su estado y el link de su formulario.">
        <Button asChild>
          <Link to={ROUTES.ADMIN_TRANSPORTISTA_NEW} viewTransition>
            <Plus />
            Nuevo transportista
          </Link>
        </Button>
      </PageHeader>

      {isLoading ? (
        <ListSkeleton rows={6} />
      ) : !transportistas ? (
        <LoadError onRetry={() => void refetch()} />
      ) : transportistas.length === 0 ? (
        <StateMessage
          icon={UsersRound}
          title="Todavía no hay transportistas"
          description="Crea el primero y mándale su link para que cargue la documentación."
        >
          <Button asChild variant="secondary">
            <Link to={ROUTES.ADMIN_TRANSPORTISTA_NEW} viewTransition>
              <UserPlus />
              Crear transportista
            </Link>
          </Button>
        </StateMessage>
      ) : (
        <>
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <SearchField label="Buscar por nombre o DNI" value={search} onChange={setSearch} className="xl:w-80" />
            <StatusFilter label="Filtrar por estado" segments={segments} value={filter} onChange={setFilter} />
          </div>

          {visible.length === 0 ? (
            <StateMessage
              icon={SearchX}
              title="Sin resultados"
              description="Ningún transportista coincide con esa búsqueda y ese estado."
            >
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('')
                  setFilter('todos')
                }}
              >
                Ver todos
              </Button>
            </StateMessage>
          ) : (
            <>
              <Card className="hidden overflow-hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-6">Nombre</TableHead>
                      <TableHead>DNI</TableHead>
                      <TableHead>Documentos</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="pr-4 text-right">
                        <span className="sr-only">Acciones</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visible.map((t) => (
                      <TableRow key={t.id} className="relative">
                        <TableCell className="pl-6">
                          <Link
                            to={`${ROUTES.ADMIN_TRANSPORTISTAS}/${t.id}`}
                            viewTransition
                            className="flex items-center gap-3 font-semibold after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
                          >
                            <PersonAvatar person={t} className="size-10" />
                            {t.firstName} {t.lastName}
                          </Link>
                        </TableCell>
                        <TableCell className="tabular-nums text-muted-foreground">{t.idDocument.number}</TableCell>
                        <TableCell>
                          <DocumentCount transportista={t} />
                        </TableCell>
                        <TableCell>
                          <CarrierStatusBadge transportista={t} />
                        </TableCell>
                        <TableCell className="pr-4">
                          <div className="relative z-10 flex items-center justify-end">
                            {sendButton(t)}
                            <TransportistaActionsMenu transportista={t} />
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>

              <ul className="space-y-3 md:hidden">
                {visible.map((t) => (
                  <li key={t.id}>
                    <Card className="relative">
                      <Link
                        to={`${ROUTES.ADMIN_TRANSPORTISTAS}/${t.id}`}
                        viewTransition
                        className="flex items-center gap-3 p-4 pb-3 after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
                      >
                        <PersonAvatar person={t} />
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold leading-snug">
                            {t.firstName} {t.lastName}
                          </span>
                          <span className="block text-sm tabular-nums text-muted-foreground">DNI {t.idDocument.number}</span>
                        </span>
                        <CarrierStatusBadge transportista={t} />
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      </Link>
                      <div className="flex items-center justify-between border-t border-border/60 py-1 pl-4 pr-1.5">
                        <DocumentCount transportista={t} />
                        <div className="relative z-10 flex items-center">
                          {sendButton(t)}
                          <TransportistaActionsMenu transportista={t} />
                        </div>
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </div>
  )
}

function DocumentCount({ transportista }: { transportista: Transportista }) {
  const complete = countCompleteDocuments(transportista)
  return (
    <span className="flex items-center gap-2 text-sm tabular-nums text-muted-foreground">
      <progress className="road-progress !h-1.5 !w-14" value={complete} max={DOCUMENTS.length} aria-hidden="true" />
      <span>
        {complete}/{DOCUMENTS.length}
        <span className="sr-only"> documentos completos</span>
      </span>
    </span>
  )
}
