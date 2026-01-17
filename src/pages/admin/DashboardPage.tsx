import { Link, useNavigate } from 'react-router-dom'
import {
  Users,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Plus,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useTransportistas } from '@/hooks/useTransportistas'
import { useExpirations } from '@/hooks/useVencimientos'
import { ROUTES } from '@/config/constants'
import { formatDate } from '@/lib/date-utils'
import { getTransportistaStatus, getTransportistaStatusLabel, getTransportistaStatusVariant } from '@/lib/utils'
import { Loader2 } from 'lucide-react'

export function DashboardPage() {
  const navigate = useNavigate()
  const { data: transportistas, isLoading: loadingTransportistas } = useTransportistas()
  const { expirations, stats, isLoading: loadingExpirations } = useExpirations()

  const isLoading = loadingTransportistas || loadingExpirations

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  const habilitadosCount = transportistas?.filter((t) => getTransportistaStatus(t) === 'habilitado').length || 0
  const activosCount = transportistas?.filter((t) => getTransportistaStatus(t) === 'activo').length || 0
  const inactivosCount = transportistas?.filter((t) => getTransportistaStatus(t) === 'inactivo').length || 0

  const urgentExpirations = expirations.filter(
    (e) => e.status === 'expired' || e.status === 'critical'
  )

  const handleCardClick = (filter: string) => {
    navigate(`${ROUTES.ADMIN_EXPIRATIONS}?filter=${filter}`)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">
            Resumen general del sistema
          </p>
        </div>
        <Link to={ROUTES.ADMIN_TRANSPORTISTA_NEW}>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Nuevo Transportista
          </Button>
        </Link>
      </div>

      {/* Stats cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Transportistas
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{habilitadosCount}</div>
            <p className="text-xs text-muted-foreground">
              habilitados / {activosCount} activos / {inactivosCount} inactivos
            </p>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:border-red-400/50 transition-colors"
          onClick={() => handleCardClick('expired')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Vencidos</CardTitle>
            <XCircle className="h-4 w-4 text-red-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-400">
              {stats.expired}
            </div>
            <p className="text-xs text-muted-foreground">
              documentos vencidos
            </p>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:border-yellow-400/50 transition-colors"
          onClick={() => handleCardClick('warning')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Por Vencer</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-400">
              {stats.critical + stats.warning}
            </div>
            <p className="text-xs text-muted-foreground">
              requieren atención
            </p>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:border-green-400/50 transition-colors"
          onClick={() => handleCardClick('valid')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Vigentes</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-400">
              {stats.valid}
            </div>
            <p className="text-xs text-muted-foreground">
              documentos al día
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Urgent expirations */}
      {urgentExpirations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Vencimientos Urgentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {urgentExpirations.slice(0, 5).map((e, index) => (
                <div
                  key={index}
                  onClick={() => navigate(`${ROUTES.ADMIN_TRANSPORTISTAS}/${e.transportistaId}`)}
                  className="flex items-center justify-between border-b border-moove-border pb-3 last:border-0 last:pb-0 cursor-pointer hover:bg-moove-surface/50 -mx-2 px-2 py-2 rounded-lg transition-colors"
                >
                  <div>
                    <p className="font-medium hover:text-primary transition-colors">
                      {e.transportistaName}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {e.documentType}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge
                      variant={e.status === 'expired' ? 'danger' : 'warning'}
                    >
                      {e.status === 'expired'
                        ? `Vencido hace ${Math.abs(e.daysRemaining)} días`
                        : `${e.daysRemaining} días restantes`}
                    </Badge>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatDate(e.expirationDate)}
                    </p>
                  </div>
                </div>
              ))}
              {urgentExpirations.length > 5 && (
                <Link
                  to={`${ROUTES.ADMIN_EXPIRATIONS}?filter=expired`}
                  className="block text-center text-sm text-primary hover:underline"
                >
                  Ver todos los vencimientos ({urgentExpirations.length})
                </Link>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent transportistas */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Transportistas Recientes</CardTitle>
          <Link to={ROUTES.ADMIN_TRANSPORTISTAS}>
            <Button variant="ghost" size="sm">
              Ver todos
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {transportistas?.slice(0, 5).map((t) => {
              const status = getTransportistaStatus(t)
              return (
                <div
                  key={t.id}
                  onClick={() => navigate(`${ROUTES.ADMIN_TRANSPORTISTAS}/${t.id}`)}
                  className="flex items-center justify-between border-b border-moove-border pb-3 last:border-0 last:pb-0 cursor-pointer hover:bg-moove-surface/50 -mx-2 px-2 py-2 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      {t.photoUrl ? (
                        <img
                          src={t.photoUrl}
                          alt={`${t.firstName} ${t.lastName}`}
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <span className="text-sm font-medium text-primary">
                          {t.firstName[0]}
                          {t.lastName[0]}
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="font-medium hover:text-primary transition-colors">
                        {t.firstName} {t.lastName}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        DNI: {t.idDocument.number}
                      </p>
                    </div>
                  </div>
                  <Badge variant={getTransportistaStatusVariant(status)}>
                    {getTransportistaStatusLabel(status)}
                  </Badge>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
