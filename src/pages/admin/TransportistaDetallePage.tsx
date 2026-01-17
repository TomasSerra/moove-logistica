import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  ArrowLeft,
  Copy,
  Check,
  FileText,
  Loader2,
} from 'lucide-react'
import { Timestamp } from 'firebase/firestore'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DocumentUploader } from '@/components/documentos/DocumentUploader'
import { MultipleImageUploader } from '@/components/documentos/MultipleImageUploader'
import { TransportistaActionsMenu } from '@/components/transportista/TransportistaActionsMenu'
import {
  useTransportista,
  useUpdateTransportista,
} from '@/hooks/useTransportistas'
import { ROUTES, DOCUMENT_TYPES } from '@/config/constants'
import { formatDate, getExpirationStatus, getStatusLabel } from '@/lib/date-utils'
import { generateTransportistaPDF, downloadPDF } from '@/lib/pdf-generator'
import { getTransportistaStatus, getTransportistaStatusLabel, getTransportistaStatusVariant } from '@/lib/utils'

export function TransportistaDetallePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: transportista, isLoading } = useTransportista(id)
  const updateTransportista = useUpdateTransportista()

  const [copiedLink, setCopiedLink] = useState(false)
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!transportista) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold mb-2">Transportista no encontrado</h2>
        <Button onClick={() => navigate(ROUTES.ADMIN_TRANSPORTISTAS)}>
          Volver a la lista
        </Button>
      </div>
    )
  }

  const copyLink = async () => {
    const fullUrl = `${window.location.origin}/form/${transportista.uniqueLink}`
    await navigator.clipboard.writeText(fullUrl)
    setCopiedLink(true)
    toast.success('Link copiado al portapapeles')
    setTimeout(() => setCopiedLink(false), 2000)
  }

  const handleDocumentUpload = async (field: string, url: string) => {
    try {
      await updateTransportista.mutateAsync({
        id: transportista.id,
        data: { [field]: url },
      })
      toast.success('Documento actualizado')
    } catch {
      toast.error('Error al actualizar el documento')
    }
  }

  const handleVehicleImagesUpdate = async (urls: string[]) => {
    try {
      await updateTransportista.mutateAsync({
        id: transportista.id,
        data: { vehicleImages: { urls } },
      })
    } catch {
      toast.error('Error al actualizar las imágenes')
    }
  }

  const handleGeneratePDF = async () => {
    setIsGeneratingPdf(true)
    try {
      const blob = await generateTransportistaPDF(transportista)
      downloadPDF(blob, `transportista_${transportista.idDocument.number}.pdf`)
      toast.success('PDF generado exitosamente')
    } catch (error) {
      console.error('Error generating PDF:', error)
      toast.error('Error al generar el PDF')
    } finally {
      setIsGeneratingPdf(false)
    }
  }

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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(ROUTES.ADMIN_TRANSPORTISTAS)}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
              {transportista.photoUrl ? (
                <img
                  src={transportista.photoUrl}
                  alt={`${transportista.firstName} ${transportista.lastName}`}
                  className="h-16 w-16 rounded-full object-cover"
                />
              ) : (
                <span className="text-xl font-bold text-primary">
                  {transportista.firstName[0]}
                  {transportista.lastName[0]}
                </span>
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold">
                {transportista.firstName} {transportista.lastName}
              </h1>
              <p className="text-muted-foreground">DNI: {transportista.idDocument.number}</p>
              {transportista.phone && (
                <p className="text-muted-foreground">Tel: +54 {transportista.phone}</p>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={getTransportistaStatusVariant(getTransportistaStatus(transportista))}>
            {getTransportistaStatusLabel(getTransportistaStatus(transportista))}
          </Badge>
          <TransportistaActionsMenu transportista={transportista} />
        </div>
      </div>

      {/* Actions */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={copyLink}>
              {copiedLink ? (
                <Check className="mr-2 h-4 w-4" />
              ) : (
                <Copy className="mr-2 h-4 w-4" />
              )}
              Copiar Link Formulario
            </Button>
            <Button variant="outline" onClick={handleGeneratePDF} disabled={isGeneratingPdf}>
              {isGeneratingPdf ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileText className="mr-2 h-4 w-4" />
              )}
              Generar PDF
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Content */}
      <Tabs defaultValue="documentos" className="space-y-4">
        <TabsList>
          <TabsTrigger value="documentos">Documentos</TabsTrigger>
          <TabsTrigger value="vehiculo">Vehículo</TabsTrigger>
          <TabsTrigger value="info">Información</TabsTrigger>
        </TabsList>

        <TabsContent value="documentos" className="space-y-4">
          {/* Personal documents */}
          <Card>
            <CardHeader>
              <CardTitle>Documentos Personales</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <DocumentUploader
                  transportistaId={transportista.id}
                  documentType={DOCUMENT_TYPES.PHOTO}
                  currentUrl={transportista.photoUrl}
                  label="Foto de Perfil"
                  onUploadComplete={(url) => handleDocumentUpload('photoUrl', url)}
                  accept={{ 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] }}
                />
                <DocumentUploader
                  transportistaId={transportista.id}
                  documentType={DOCUMENT_TYPES.ID_FRONT}
                  currentUrl={transportista.idDocument.frontUrl}
                  label="DNI Frente"
                  onUploadComplete={(url) =>
                    updateTransportista.mutate({
                      id: transportista.id,
                      data: { 'idDocument.frontUrl': url },
                    })
                  }
                />
                <DocumentUploader
                  transportistaId={transportista.id}
                  documentType={DOCUMENT_TYPES.ID_BACK}
                  currentUrl={transportista.idDocument.backUrl}
                  label="DNI Dorso"
                  onUploadComplete={(url) =>
                    updateTransportista.mutate({
                      id: transportista.id,
                      data: { 'idDocument.backUrl': url },
                    })
                  }
                />
              </div>
            </CardContent>
          </Card>

          {/* Documents with expiration */}
          <Card>
            <CardHeader>
              <CardTitle>Documentos con Vencimiento</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Registro de Conducir */}
              <div className="p-4 border border-moove-border rounded-lg space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">Registro de Conducir</h4>
                  {transportista.driverLicense?.expirationDate && (
                    <Badge variant={getBadgeVariant(transportista.driverLicense.expirationDate)}>
                      {getStatusLabel(getExpirationStatus(transportista.driverLicense.expirationDate))} -{' '}
                      {formatDate(transportista.driverLicense.expirationDate)}
                    </Badge>
                  )}
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <DocumentUploader
                    transportistaId={transportista.id}
                    documentType={DOCUMENT_TYPES.DRIVER_LICENSE}
                    currentUrl={transportista.driverLicense?.url}
                    label="Frente"
                    onUploadComplete={(url) =>
                      updateTransportista.mutate({
                        id: transportista.id,
                        data: {
                          driverLicense: {
                            ...transportista.driverLicense,
                            url,
                          },
                        },
                      })
                    }
                  />
                  <DocumentUploader
                    transportistaId={transportista.id}
                    documentType={DOCUMENT_TYPES.DRIVER_LICENSE_BACK}
                    currentUrl={transportista.driverLicense?.backUrl}
                    label="Dorso"
                    onUploadComplete={(url) =>
                      updateTransportista.mutate({
                        id: transportista.id,
                        data: {
                          driverLicense: {
                            ...transportista.driverLicense,
                            backUrl: url,
                          },
                        },
                      })
                    }
                  />
                </div>
                <div>
                  <Label>Fecha de Vencimiento</Label>
                  <Input
                    type="date"
                    className="max-w-xs mt-1"
                    value={
                      transportista.driverLicense?.expirationDate
                        ? formatDate(transportista.driverLicense.expirationDate, 'yyyy-MM-dd')
                        : ''
                    }
                    onChange={(e) =>
                      updateTransportista.mutate({
                        id: transportista.id,
                        data: {
                          driverLicense: {
                            ...transportista.driverLicense,
                            expirationDate: e.target.value
                              ? Timestamp.fromDate(new Date(e.target.value))
                              : null,
                          },
                        },
                      })
                    }
                  />
                </div>
              </div>

              {/* Other documents with similar pattern - simplified for brevity */}
              {[
                { key: 'vehicleInspection', label: 'VTV', docType: DOCUMENT_TYPES.VEHICLE_INSPECTION },
                { key: 'insurancePolicy', label: 'Póliza de Seguro', docType: DOCUMENT_TYPES.INSURANCE_POLICY },
                { key: 'senasa', label: 'SENASA', docType: DOCUMENT_TYPES.SENASA },
                { key: 'healthCard', label: 'Libreta Sanitaria', docType: DOCUMENT_TYPES.HEALTH_CARD },
                { key: 'municipalPermit', label: 'Habilitación Municipal', docType: DOCUMENT_TYPES.MUNICIPAL_PERMIT },
                { key: 'disinfectionCert', label: 'Certificado de Desinfección', docType: DOCUMENT_TYPES.DISINFECTION_CERT },
              ].map(({ key, label, docType }) => {
                const doc = transportista[key as keyof typeof transportista] as {
                  url?: string
                  expirationDate?: Timestamp
                } | undefined
                return (
                  <div key={key} className="p-4 border border-moove-border rounded-lg space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">{label}</h4>
                      {doc?.expirationDate && (
                        <Badge variant={getBadgeVariant(doc.expirationDate)}>
                          {getStatusLabel(getExpirationStatus(doc.expirationDate))} -{' '}
                          {formatDate(doc.expirationDate)}
                        </Badge>
                      )}
                    </div>
                    <DocumentUploader
                      transportistaId={transportista.id}
                      documentType={docType}
                      currentUrl={doc?.url}
                      label="Documento"
                      onUploadComplete={(url) =>
                        updateTransportista.mutate({
                          id: transportista.id,
                          data: {
                            [key]: {
                              ...doc,
                              url,
                            },
                          },
                        })
                      }
                    />
                    <div>
                      <Label>Fecha de Vencimiento</Label>
                      <Input
                        type="date"
                        className="max-w-xs mt-1"
                        value={
                          doc?.expirationDate
                            ? formatDate(doc.expirationDate, 'yyyy-MM-dd')
                            : ''
                        }
                        onChange={(e) =>
                          updateTransportista.mutate({
                            id: transportista.id,
                            data: {
                              [key]: {
                                ...doc,
                                expirationDate: e.target.value
                                  ? Timestamp.fromDate(new Date(e.target.value))
                                  : null,
                              },
                            },
                          })
                        }
                      />
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>

          {/* Cedula Verde */}
          <Card>
            <CardHeader>
              <CardTitle>Cédula Verde</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <DocumentUploader
                  transportistaId={transportista.id}
                  documentType={DOCUMENT_TYPES.VEHICLE_REGISTRATION}
                  currentUrl={transportista.vehicleRegistration?.url}
                  label="Frente"
                  onUploadComplete={(url) =>
                    updateTransportista.mutate({
                      id: transportista.id,
                      data: {
                        vehicleRegistration: {
                          ...transportista.vehicleRegistration,
                          url,
                        },
                      },
                    })
                  }
                />
                <DocumentUploader
                  transportistaId={transportista.id}
                  documentType={DOCUMENT_TYPES.VEHICLE_REGISTRATION_BACK}
                  currentUrl={transportista.vehicleRegistration?.backUrl}
                  label="Dorso"
                  onUploadComplete={(url) =>
                    updateTransportista.mutate({
                      id: transportista.id,
                      data: {
                        vehicleRegistration: {
                          ...transportista.vehicleRegistration,
                          backUrl: url,
                        },
                      },
                    })
                  }
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="vehiculo">
          <Card>
            <CardHeader>
              <CardTitle>Imágenes del Vehículo</CardTitle>
            </CardHeader>
            <CardContent>
              <MultipleImageUploader
                transportistaId={transportista.id}
                documentType={DOCUMENT_TYPES.VEHICLE}
                currentUrls={transportista.vehicleImages?.urls || []}
                label="Fotos del vehículo"
                onUploadComplete={handleVehicleImagesUpdate}
                maxFiles={10}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="info" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Datos de Contacto</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="max-w-sm">
                <Label>Celular</Label>
                <div className="flex mt-1">
                  <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-muted-foreground text-sm">
                    +54
                  </span>
                  <Input
                    placeholder="1123456789"
                    className="rounded-l-none"
                    value={transportista.phone || ''}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '')
                      updateTransportista.mutate({
                        id: transportista.id,
                        data: { phone: value },
                      })
                    }}
                  />
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  Número de celular sin el 0 ni el 15
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Información del Sistema</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label className="text-muted-foreground">ID</Label>
                  <p className="font-mono text-sm">{transportista.id}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Link Único</Label>
                  <p className="font-mono text-sm">{transportista.uniqueLink}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Creado</Label>
                  <p>{formatDate(transportista.createdAt, "d 'de' MMMM 'de' yyyy, HH:mm")}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Última actualización</Label>
                  <p>{formatDate(transportista.updatedAt, "d 'de' MMMM 'de' yyyy, HH:mm")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
