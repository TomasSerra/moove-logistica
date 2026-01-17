import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Copy, Check, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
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
import { Card, CardContent } from '@/components/ui/card'
import { TransportistaActionsMenu } from '@/components/transportista/TransportistaActionsMenu'
import { useTransportistas } from '@/hooks/useTransportistas'
import { ROUTES } from '@/config/constants'
import { getTransportistaStatus, getTransportistaStatusLabel, getTransportistaStatusVariant } from '@/lib/utils'

export function TransportistasListPage() {
  const navigate = useNavigate()
  const { data: transportistas, isLoading } = useTransportistas()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'todos' | 'habilitados' | 'activos' | 'inactivos'>('todos')
  const [copiedLink, setCopiedLink] = useState<string | null>(null)

  const filteredTransportistas = transportistas?.filter((t) => {
    const matchesSearch =
      t.firstName.toLowerCase().includes(search.toLowerCase()) ||
      t.lastName.toLowerCase().includes(search.toLowerCase()) ||
      t.idDocument.number.includes(search)

    const status = getTransportistaStatus(t)
    const matchesFilter =
      filter === 'todos' ||
      (filter === 'habilitados' && status === 'habilitado') ||
      (filter === 'activos' && status === 'activo') ||
      (filter === 'inactivos' && status === 'inactivo')

    return matchesSearch && matchesFilter
  })

  const copyLink = async (e: React.MouseEvent, uniqueLink: string) => {
    e.stopPropagation()
    const fullUrl = `${window.location.origin}/form/${uniqueLink}`
    await navigator.clipboard.writeText(fullUrl)
    setCopiedLink(uniqueLink)
    toast.success('Link copiado al portapapeles')
    setTimeout(() => setCopiedLink(null), 2000)
  }

  const handleRowClick = (id: string) => {
    navigate(`${ROUTES.ADMIN_TRANSPORTISTAS}/${id}`)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Transportistas</h1>
          <p className="text-muted-foreground">
            Gestiona los transportistas registrados
          </p>
        </div>
        <Link to={ROUTES.ADMIN_TRANSPORTISTA_NEW}>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Nuevo Transportista
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nombre o DNI..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select
              value={filter}
              onValueChange={(v) => setFilter(v as typeof filter)}
            >
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Filtrar por estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="habilitados">Habilitados</SelectItem>
                <SelectItem value="activos">Activos</SelectItem>
                <SelectItem value="inactivos">Inactivos</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>DNI</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Link Formulario</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTransportistas?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">
                    <p className="text-muted-foreground">
                      No se encontraron transportistas
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                filteredTransportistas?.map((t) => {
                  const status = getTransportistaStatus(t)
                  return (
                    <TableRow
                      key={t.id}
                      onClick={() => handleRowClick(t.id)}
                      className="cursor-pointer hover:bg-moove-surface/50"
                    >
                      <TableCell>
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
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{t.idDocument.number}</TableCell>
                      <TableCell>
                        <Badge variant={getTransportistaStatusVariant(status)}>
                          {getTransportistaStatusLabel(status)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => copyLink(e, t.uniqueLink)}
                          className="text-xs"
                        >
                          {copiedLink === t.uniqueLink ? (
                            <Check className="h-4 w-4 text-green-400" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                          <span className="ml-2 hidden sm:inline">Copiar link</span>
                        </Button>
                      </TableCell>
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <TransportistaActionsMenu transportista={t} />
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
