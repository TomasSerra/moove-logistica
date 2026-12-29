import { CalendarDays, CircleCheck, ChevronRight, List, ListFilter } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { ExpirationBadge } from '@/components/common/ExpirationBadge'
import { IconTile } from '@/components/common/IconTile'
import { LoadError } from '@/components/common/LoadError'
import { PageHeader } from '@/components/common/PageHeader'
import { SegmentedControl, type Segment } from '@/components/common/SegmentedControl'
import { ListSkeleton, Skeleton } from '@/components/common/Skeleton'
import { StateMessage } from '@/components/common/StateMessage'
import { StatusFilter } from '@/components/common/StatusFilter'
import { Button } from '@/components/ui/button'
import { ExpirationCalendar } from '@/components/vencimientos/ExpirationCalendar'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DOCUMENT_ICONS } from '@/config/documents'
import { EXPIRATION_STATUS } from '@/config/status'
import { useExpirations } from '@/hooks/useVencimientos'
import { describeDaysRemaining, formatDate, type ExpirationStatus } from '@/lib/date-utils'
import { expirationLink } from '@/lib/links'

type Filter = 'all' | ExpirationStatus

type View = 'list' | 'calendar'

const VIEWS: Segment<View>[] = [
  { value: 'list', label: 'Lista', icon: List },
  { value: 'calendar', label: 'Calendario', icon: CalendarDays },
]

const STATUSES = Object.keys(EXPIRATION_STATUS) as ExpirationStatus[]

export function ExpirationsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { expirations, stats, isLoading, isError, refetch } = useExpirations()

  const requested = searchParams.get('filter') as ExpirationStatus
  const filter: Filter = STATUSES.includes(requested) ? requested : 'all'
  const view: View = searchParams.get('view') === 'calendar' ? 'calendar' : 'list'

  const setParam = (name: string, value: string | null) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(name, value)
        else next.delete(name)
        return next
      },
      { replace: true, preventScrollReset: true }
    )
  const setFilter = (next: Filter) => setParam('filter', next === 'all' ? null : next)

  const visible = filter === 'all' ? expirations : expirations.filter(({ status }) => status === filter)
  const segments: Segment<Filter>[] = [
    { value: 'all', label: 'Todos', icon: ListFilter, count: stats.total },
    ...STATUSES.map((status) => ({
      value: status,
      label: EXPIRATION_STATUS[status].plural,
      icon: EXPIRATION_STATUS[status].icon,
      count: stats[status],
    })),
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vencimientos"
        description={view === 'list' ? 'Los más urgentes primero.' : 'Toca un día para ver qué vence.'}
      >
        <SegmentedControl
          label="Forma de ver los vencimientos"
          segments={VIEWS}
          value={view}
          onChange={(next) => setParam('view', next === 'list' ? null : next)}
        />
      </PageHeader>

      {isLoading ? (
        view === 'list' ? <ListSkeleton rows={7} /> : <Skeleton className="h-[28rem] rounded-3xl" />
      ) : isError ? (
        <LoadError onRetry={() => void refetch()} />
      ) : view === 'calendar' ? (
        <ExpirationCalendar expirations={expirations} />
      ) : (
        <>
          <StatusFilter label="Filtrar por estado" segments={segments} value={filter} onChange={setFilter} />

          {visible.length === 0 ? (
            <StateMessage
              icon={CircleCheck}
              title={filter === 'all' ? 'Todavía no hay vencimientos' : 'Nada en este estado'}
              description={
                filter === 'all'
                  ? 'Aparecen acá cuando los transportistas cargan documentos con fecha.'
                  : 'Ningún documento figura así en este momento.'
              }
            >
              {filter !== 'all' && (
                <Button variant="secondary" onClick={() => setFilter('all')}>
                  Ver todos
                </Button>
              )}
            </StateMessage>
          ) : (
            <>
              <Card className="hidden overflow-hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-6">Documento</TableHead>
                      <TableHead>Transportista</TableHead>
                      <TableHead>Vencimiento</TableHead>
                      <TableHead className="pr-6">Estado</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visible.map((item) => (
                      <TableRow key={`${item.transportistaId}-${item.documentKey}`} className="relative">
                        <TableCell className="pl-6">
                          <Link
                            to={expirationLink(item)}
                            viewTransition
                            aria-label={`${item.documentType} de ${item.transportistaName}`}
                            className="flex items-center gap-3 font-semibold after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
                          >
                            <IconTile icon={DOCUMENT_ICONS[item.documentKey]} size="sm" variant="flat" />
                            {item.documentType}
                          </Link>
                        </TableCell>
                        <TableCell>{item.transportistaName}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          <span className="block tabular-nums">{formatDate(item.expirationDate)}</span>
                          <span className="block text-muted-foreground">{describeDaysRemaining(item.daysRemaining)}</span>
                        </TableCell>
                        <TableCell className="pr-6">
                          <ExpirationBadge status={item.status} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>

              <Card className="overflow-hidden md:hidden">
                <ul className="divide-y divide-border/60">
                  {visible.map((item) => (
                    <li key={`${item.transportistaId}-${item.documentKey}`}>
                      <Link
                        to={expirationLink(item)}
                        viewTransition
                        className="flex items-center gap-3 p-4 transition-colors active:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                      >
                        <IconTile icon={DOCUMENT_ICONS[item.documentKey]} size="sm" variant="flat" />
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold leading-snug">{item.documentType}</span>
                          <span className="block text-sm text-muted-foreground">{item.transportistaName}</span>
                          <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                            <ExpirationBadge status={item.status} />
                            {describeDaysRemaining(item.daysRemaining)}
                          </span>
                        </span>
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  )
}
