import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Download, User, FileText, CheckCircle, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { useTransportista } from '@/hooks/useTransportistas'
import { ROUTES } from '@/config/constants'
import { formatDate, getExpirationStatus, getStatusLabel } from '@/lib/date-utils'
import { generateTransportistaPDF, downloadPDF } from '@/lib/pdf-generator'
import type { Timestamp } from 'firebase/firestore'

export function TransportistaPublicPage() {
  const { id } = useParams<{ id: string }>()
  const { data: transportista, isLoading } = useTransportista(id)
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!transportista || !transportista.active) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold mb-2">Transportista no encontrado</h2>
        <p className="text-muted-foreground mb-4">
          El transportista que buscas no existe o no está activo
        </p>
        <Link to={ROUTES.TRANSPORTISTAS_PUBLIC}>
          <Button>Ver todos los transportistas</Button>
        </Link>
      </div>
    )
  }

  const handleDownloadPDF = async () => {
    setIsGeneratingPdf(true)
    try {
      const blob = await generateTransportistaPDF(transportista)
      downloadPDF(blob, `transportista_${transportista.idDocument.number}.pdf`)
      toast.success('PDF descargado')
    } catch (error) {
      console.error('Error generating PDF:', error)
      toast.error('Error al generar el PDF')
    } finally {
      setIsGeneratingPdf(false)
    }
  }

  const documentosEstado = [
    { label: 'Registro de Conducir', doc: transportista.driverLicense },
    { label: 'VTV', doc: transportista.vehicleInspection },
    { label: 'Póliza de Seguro', doc: transportista.insurancePolicy },
    { label: 'SENASA', doc: transportista.senasa },
    { label: 'Libreta Sanitaria', doc: transportista.healthCard },
    { label: 'Habilitación Municipal', doc: transportista.municipalPermit },
    { label: 'Desinfección', doc: transportista.disinfectionCert },
  ].filter((d) => d.doc?.expirationDate)

  const getBadgeVariant = (fecha: Timestamp | undefined) => {
    if (!fecha) return 'secondary'
    const status = getExpirationStatus(fecha)
    switch (status) {
      case 'expired': return 'danger'
      case 'critical': return 'warning'
      case 'warning': return 'warning'
      case 'valid': return 'success'
      default: return 'secondary'
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Back button */}
      <Link to={ROUTES.TRANSPORTISTAS_PUBLIC}>
        <Button variant="ghost" size="sm">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver
        </Button>
      </Link>

      {/* Profile header */}
      <Card className="bg-moove-surface border-moove-border">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              {transportista.photoUrl ? (
                <img
                  src={transportista.photoUrl}
                  alt={`${transportista.firstName} ${transportista.lastName}`}
                  className="h-24 w-24 rounded-full object-cover"
                />
              ) : (
                <User className="h-12 w-12 text-primary" />
              )}
            </div>
            <div className="text-center sm:text-left flex-1">
              <h1 className="text-2xl font-bold">
                {transportista.firstName} {transportista.lastName}
              </h1>
              <p className="text-muted-foreground">DNI: {transportista.idDocument.number}</p>
              <div className="flex flex-wrap gap-2 mt-3 justify-center sm:justify-start">
                <Badge variant="success">
                  <CheckCircle className="mr-1 h-3 w-3" />
                  Transportista Verificado
                </Badge>
              </div>
            </div>
            <div>
              <Button onClick={handleDownloadPDF} disabled={isGeneratingPdf}>
                {isGeneratingPdf ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Download className="mr-2 h-4 w-4" />
                )}
                Descargar Ficha
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Documentation status */}
      {documentosEstado.length > 0 && (
        <Card className="bg-moove-surface border-moove-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Estado de Documentación
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {documentosEstado.map((item, index) => (
                <div key={index}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{item.label}</span>
                    <div className="flex items-center gap-2">
                      <Badge variant={getBadgeVariant(item.doc?.expirationDate)}>
                        {getStatusLabel(getExpirationStatus(item.doc?.expirationDate))}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {formatDate(item.doc?.expirationDate)}
                      </span>
                    </div>
                  </div>
                  {index < documentosEstado.length - 1 && (
                    <Separator className="mt-4" />
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Vehicle images */}
      {transportista.vehicleImages?.urls &&
        transportista.vehicleImages.urls.length > 0 && (
          <Card className="bg-moove-surface border-moove-border">
            <CardHeader>
              <CardTitle>Vehículo</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {transportista.vehicleImages.urls.map((url: string, index: number) => (
                  <a
                    key={index}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <img
                      src={url}
                      alt={`Vehículo ${index + 1}`}
                      className="w-full h-32 object-cover rounded-lg hover:opacity-80 transition-opacity"
                    />
                  </a>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
    </div>
  )
}
