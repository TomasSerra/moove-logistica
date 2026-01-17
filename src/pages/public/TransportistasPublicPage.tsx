import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, User, Loader2 } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useTransportistas } from '@/hooks/useTransportistas'
import { ROUTES } from '@/config/constants'

export function TransportistasPublicPage() {
  const { data: transportistas, isLoading } = useTransportistas(true) // only active
  const [search, setSearch] = useState('')

  const filteredTransportistas = transportistas?.filter((t) => {
    const searchLower = search.toLowerCase()
    return (
      t.firstName.toLowerCase().includes(searchLower) ||
      t.lastName.toLowerCase().includes(searchLower)
    )
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold">Nuestros Transportistas</h1>
        <p className="text-muted-foreground">
          Conoce a nuestro equipo de transportistas verificados
        </p>
      </div>

      {/* Search */}
      <div className="max-w-md mx-auto">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nombre..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Grid */}
      {filteredTransportistas?.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No se encontraron transportistas</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTransportistas?.map((t) => (
            <Link key={t.id} to={`${ROUTES.TRANSPORTISTAS_PUBLIC}/${t.id}`}>
              <Card className="bg-moove-surface border-moove-border hover:border-primary/50 transition-colors">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      {t.photoUrl ? (
                        <img
                          src={t.photoUrl}
                          alt={`${t.firstName} ${t.lastName}`}
                          className="h-16 w-16 rounded-full object-cover"
                        />
                      ) : (
                        <User className="h-8 w-8 text-primary" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold truncate">
                        {t.firstName} {t.lastName}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        DNI: {t.idDocument.number}
                      </p>
                      <Badge variant="success" className="mt-2">
                        Verificado
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
