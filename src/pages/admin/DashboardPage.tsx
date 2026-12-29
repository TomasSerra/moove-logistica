import { ArrowRight, ChevronRight, Plus, UserPlus, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Truck } from '@/components/brand/Truck'
import { CarrierStatusBadge } from '@/components/common/CarrierStatusBadge'
import { IconTile } from '@/components/common/IconTile'
import { LoadError } from '@/components/common/LoadError'
import { PageHeader } from '@/components/common/PageHeader'
import { PersonAvatar } from '@/components/common/PersonAvatar'
import { ListSkeleton, Skeleton } from '@/components/common/Skeleton'
import { StateMessage } from '@/components/common/StateMessage'
import { ExpirationBadge } from '@/components/common/ExpirationBadge'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { ROUTES } from '@/config/constants'
import { DOCUMENT_ICONS } from '@/config/documents'
import { EXPIRATION_STATUS } from '@/config/status'
import { useAuth } from '@/hooks/useAuth'
import { useTransportistas } from '@/hooks/useTransportistas'
import { useExpirations } from '@/hooks/useVencimientos'
import { describeDaysRemaining, type ExpirationStatus } from '@/lib/date-utils'
import { expirationLink } from '@/lib/links'
import { getTransportistaStatus, getTransportistaStatusLabel } from '@/lib/utils'

const SUMMARY: ExpirationStatus[] = ['expired', 'critical', 'warning', 'valid']
const MAX_ROWS = 5

const rowLink =
  'flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-accent/60 focus-visible:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-6'

export function DashboardPage() {
  const { userData } = useAuth()
  const { data: transportistas } = useTransportistas()
  const { expirations, stats, isLoading, isError, refetch } = useExpirations()

  const urgent = expirations.filter(({ status }) => status === 'expired' || status === 'critical')
  const firstName = userData?.name?.split(' ')[0]

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageHeader title={firstName ? `Hola, ${firstName}` : 'Inicio'} description="Así está la documentación hoy.">
        <Button asChild>
          <Link to={ROUTES.ADMIN_TRANSPORTISTA_NEW} viewTransition>
            <Plus />
            Nuevo transportista
          </Link>
        </Button>
      </PageHeader>

      {isLoading ? (
        <DashboardSkeleton />
      ) : isError || !transportistas ? (
        <LoadError onRetry={() => void refetch()} />
      ) : (
        <>
          <section aria-label="Documentos por estado" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            {SUMMARY.map((status, index) => {
              const { plural, icon, hue } = EXPIRATION_STATUS[status]
              return (
                <Link
                  key={status}
                  to={`${ROUTES.ADMIN_EXPIRATIONS}?filter=${status}`}
                  viewTransition
                  style={{ animationDelay: `${index * 50}ms` }}
                  className="group flex animate-rise items-center gap-3 rounded-3xl sm:gap-4 border border-border/70 bg-card p-3 shadow-soft transition-[box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98] sm:p-5"
                >
                  <IconTile icon={icon} hue={hue} className="max-sm:size-10 max-sm:rounded-xl" />
                  <span>
                    <span className="block text-2xl font-bold sm:text-3xl leading-none tabular-nums tracking-tight">
                      {stats[status]}
                    </span>
                    <span className="mt-1 block text-sm text-muted-foreground">{plural}</span>
                  </span>
                </Link>
              )
            })}
          </section>

          <div className="grid items-start gap-6 xl:grid-cols-[3fr_2fr]">
            <Card className="overflow-hidden">
              <CardHeader className="flex-row items-center justify-between gap-3 space-y-0 pb-3">
                <CardTitle>
                  <h2>Para resolver ahora</h2>
                </CardTitle>
                {urgent.length > MAX_ROWS && (
                  <SeeAll to={ROUTES.ADMIN_EXPIRATIONS} label={`Ver los ${urgent.length}`} />
                )}
              </CardHeader>
              {urgent.length === 0 ? (
                <StateMessage
                  illustration={<Truck road className="!w-36 text-brand" />}
                  title="Todo en regla"
                  description="Ningún documento venció ni está a punto de vencer."
                  className="pt-4"
                />
              ) : (
                <ul className="divide-y divide-border/60 pb-2">
                  {urgent.slice(0, MAX_ROWS).map((item) => (
                    <li key={`${item.transportistaId}-${item.documentKey}`}>
                      <Link to={expirationLink(item)} viewTransition className={rowLink}>
                        <IconTile icon={DOCUMENT_ICONS[item.documentKey]} size="sm" variant="flat" />
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold leading-snug">{item.documentType}</span>
                          <span className="block text-sm text-muted-foreground">
                            {item.transportistaName}
                            <span className="block sm:inline sm:before:content-['_·_']">
                              {describeDaysRemaining(item.daysRemaining)}
                            </span>
                          </span>
                        </span>
                        <ExpirationBadge status={item.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="overflow-hidden">
              <CardHeader className="flex-row items-center justify-between gap-3 space-y-0 pb-3">
                <CardTitle>
                  <h2>Transportistas</h2>
                </CardTitle>
                {transportistas.length > 0 && <SeeAll to={ROUTES.ADMIN_TRANSPORTISTAS} label="Ver todos" />}
              </CardHeader>
              {transportistas.length === 0 ? (
                <StateMessage
                  icon={UsersRound}
                  title="Todavía no hay transportistas"
                  description="Crea el primero y mándale su link para que cargue la documentación."
                  className="pt-4"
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
                  <p className="px-5 pb-3 text-sm text-muted-foreground sm:px-6">
                    {(['habilitado', 'activo', 'inactivo'] as const)
                      .map((status) => {
                        const count = transportistas.filter((t) => getTransportistaStatus(t) === status).length
                        return `${count} ${getTransportistaStatusLabel(status, count).toLowerCase()}`
                      })
                      .join(', ')}
                  </p>
                  <ul className="divide-y divide-border/60 border-t border-border/60 pb-2">
                    {transportistas.slice(0, MAX_ROWS).map((t) => (
                      <li key={t.id}>
                        <Link to={`${ROUTES.ADMIN_TRANSPORTISTAS}/${t.id}`} viewTransition className={rowLink}>
                          <PersonAvatar person={t} className="size-10" />
                          <span className="min-w-0 flex-1 truncate font-semibold">
                            {t.firstName} {t.lastName}
                          </span>
                          <CarrierStatusBadge transportista={t} />
                          <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  )
}

function SeeAll({ to, label }: { to: string; label: string }) {
  return (
    <Button asChild variant="ghost" size="sm" className="-my-2 -mr-3 text-brand">
      <Link to={to} viewTransition>
        {label}
        <ArrowRight />
      </Link>
    </Button>
  )
}

function DashboardSkeleton() {
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {SUMMARY.map((status) => (
          <Skeleton key={status} className="h-[4.25rem] rounded-3xl sm:h-[5.5rem]" />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[3fr_2fr]">
        <ListSkeleton />
        <ListSkeleton className="max-xl:hidden" />
      </div>
    </>
  )
}
