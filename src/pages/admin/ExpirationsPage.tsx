import { useState, useEffect } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { Calendar } from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useFilteredExpirations } from '@/hooks/useVencimientos'
import { ROUTES } from '@/config/constants'
import { formatDate, getStatusLabel } from '@/lib/date-utils'
import { Loader2 } from 'lucide-react'

type FilterType = 'all' | 'expired' | 'critical' | 'warning' | 'valid'

export function ExpirationsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const initialFilter = (searchParams.get('filter') as FilterType) || 'all'
  const [filter, setFilter] = useState<FilterType>(initialFilter)
  const { expirations, stats, isLoading } = useFilteredExpirations(filter)

  // Update filter when URL changes
  useEffect(() => {
    const urlFilter = searchParams.get('filter') as FilterType
    if (urlFilter && urlFilter !== filter) {
      setFilter(urlFilter)
    }
  }, [searchParams])

  // Update URL when filter changes
  const handleFilterChange = (newFilter: FilterType) => {
    setFilter(newFilter)
    if (newFilter === 'all') {
      setSearchParams({})
    } else {
      setSearchParams({ filter: newFilter })
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  const getBadgeVariant = (status: string) => {
    switch (status) {
      case 'expired':
        return 'danger'
      case 'critical':
        return 'warning'
      case 'warning':
        return 'warning'
      case 'valid':
        return 'success'
      default:
        return 'secondary'
    }
  }

  const handleRowClick = (transportistaId: string) => {
    navigate(`${ROUTES.ADMIN_TRANSPORTISTAS}/${transportistaId}`)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Vencimientos</h1>
          <p className="text-muted-foreground">
            Control de documentación próxima a vencer
          </p>
        </div>
        <Link to={ROUTES.ADMIN_CALENDAR}>
          <Button variant="outline">
            <Calendar className="mr-2 h-4 w-4" />
            Ver Calendario
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card
          className={`cursor-pointer transition-colors hover:border-red-400/50 ${filter === 'expired' ? 'border-red-500' : ''}`}
          onClick={() => handleFilterChange('expired')}
        >
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-red-400">
              {stats.expired}
            </div>
            <p className="text-sm text-muted-foreground">Vencidos</p>
          </CardContent>
        </Card>
        <Card
          className={`cursor-pointer transition-colors hover:border-orange-400/50 ${filter === 'critical' ? 'border-orange-500' : ''}`}
          onClick={() => handleFilterChange('critical')}
        >
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-orange-400">
              {stats.critical}
            </div>
            <p className="text-sm text-muted-foreground">Críticos</p>
          </CardContent>
        </Card>
        <Card
          className={`cursor-pointer transition-colors hover:border-yellow-400/50 ${filter === 'warning' ? 'border-yellow-500' : ''}`}
          onClick={() => handleFilterChange('warning')}
        >
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-yellow-400">
              {stats.warning}
            </div>
            <p className="text-sm text-muted-foreground">Por vencer</p>
          </CardContent>
        </Card>
        <Card
          className={`cursor-pointer transition-colors hover:border-green-400/50 ${filter === 'valid' ? 'border-green-500' : ''}`}
          onClick={() => handleFilterChange('valid')}
        >
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-green-400">
              {stats.valid}
            </div>
            <p className="text-sm text-muted-foreground">Vigentes</p>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Lista de Vencimientos</CardTitle>
          <Select
            value={filter}
            onValueChange={(v) => handleFilterChange(v as FilterType)}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filtrar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="expired">Vencidos</SelectItem>
              <SelectItem value="critical">Críticos</SelectItem>
              <SelectItem value="warning">Por vencer</SelectItem>
              <SelectItem value="valid">Vigentes</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Transportista</TableHead>
                <TableHead>Documento</TableHead>
                <TableHead>Vencimiento</TableHead>
                <TableHead>Días</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {expirations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">
                    <p className="text-muted-foreground">
                      No hay vencimientos para mostrar
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                expirations.map((e, index) => (
                  <TableRow
                    key={index}
                    onClick={() => handleRowClick(e.transportistaId)}
                    className="cursor-pointer hover:bg-moove-surface/50"
                  >
                    <TableCell>
                      <span className="font-medium hover:text-primary transition-colors">
                        {e.transportistaName}
                      </span>
                    </TableCell>
                    <TableCell>{e.documentType}</TableCell>
                    <TableCell>{formatDate(e.expirationDate)}</TableCell>
                    <TableCell>
                      {e.daysRemaining < 0
                        ? `${Math.abs(e.daysRemaining)} días vencido`
                        : `${e.daysRemaining} días`}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getBadgeVariant(e.status)}>
                        {getStatusLabel(e.status)}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
