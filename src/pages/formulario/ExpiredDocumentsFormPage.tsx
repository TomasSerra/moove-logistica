import { useState, useCallback, useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { useDropzone } from 'react-dropzone'
import { Timestamp } from 'firebase/firestore'
import { toast, Toaster } from 'sonner'
import {
  CheckCircle,
  Loader2,
  Camera,
  X,
  Eye,
  Trash2,
  AlertTriangle,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useTransportistaByUniqueLink, useUpdateTransportista } from '@/hooks/useTransportistas'
import { compressImage } from '@/lib/compression'
import { uploadFile } from '@/lib/firebase/storage'
import { DOCUMENT_TYPES, MAX_FILE_SIZE } from '@/config/constants'
import { getExpirationStatus, formatDate, getStatusLabel } from '@/lib/date-utils'
import type { DocumentType, Transportista } from '@/types/transportista'

interface ExpiredDocument {
  key: DocumentType
  backKey?: DocumentType
  label: string
  hasBack?: boolean
  fieldName: string
  expirationDate?: Timestamp
}

// Get list of expired documents for a transportista
function getExpiredDocuments(transportista: Transportista): ExpiredDocument[] {
  const documents: ExpiredDocument[] = []

  // Check driver license
  if (transportista.driverLicense?.expirationDate) {
    const status = getExpirationStatus(transportista.driverLicense.expirationDate)
    if (status === 'expired' || status === 'critical') {
      documents.push({
        key: DOCUMENT_TYPES.DRIVER_LICENSE as DocumentType,
        backKey: DOCUMENT_TYPES.DRIVER_LICENSE_BACK as DocumentType,
        label: 'Registro de Conducir',
        hasBack: true,
        fieldName: 'driverLicense',
        expirationDate: transportista.driverLicense.expirationDate,
      })
    }
  }

  // Check VTV
  if (transportista.vehicleInspection?.expirationDate) {
    const status = getExpirationStatus(transportista.vehicleInspection.expirationDate)
    if (status === 'expired' || status === 'critical') {
      documents.push({
        key: DOCUMENT_TYPES.VEHICLE_INSPECTION as DocumentType,
        label: 'VTV',
        fieldName: 'vehicleInspection',
        expirationDate: transportista.vehicleInspection.expirationDate,
      })
    }
  }

  // Check insurance
  if (transportista.insurancePolicy?.expirationDate) {
    const status = getExpirationStatus(transportista.insurancePolicy.expirationDate)
    if (status === 'expired' || status === 'critical') {
      documents.push({
        key: DOCUMENT_TYPES.INSURANCE_POLICY as DocumentType,
        label: 'Póliza de Seguro',
        fieldName: 'insurancePolicy',
        expirationDate: transportista.insurancePolicy.expirationDate,
      })
    }
  }

  // Check SENASA
  if (transportista.senasa?.expirationDate) {
    const status = getExpirationStatus(transportista.senasa.expirationDate)
    if (status === 'expired' || status === 'critical') {
      documents.push({
        key: DOCUMENT_TYPES.SENASA as DocumentType,
        label: 'SENASA',
        fieldName: 'senasa',
        expirationDate: transportista.senasa.expirationDate,
      })
    }
  }

  // Check health card
  if (transportista.healthCard?.expirationDate) {
    const status = getExpirationStatus(transportista.healthCard.expirationDate)
    if (status === 'expired' || status === 'critical') {
      documents.push({
        key: DOCUMENT_TYPES.HEALTH_CARD as DocumentType,
        label: 'Libreta Sanitaria',
        fieldName: 'healthCard',
        expirationDate: transportista.healthCard.expirationDate,
      })
    }
  }

  // Check municipal permit
  if (transportista.municipalPermit?.expirationDate) {
    const status = getExpirationStatus(transportista.municipalPermit.expirationDate)
    if (status === 'expired' || status === 'critical') {
      documents.push({
        key: DOCUMENT_TYPES.MUNICIPAL_PERMIT as DocumentType,
        label: 'Habilitación Municipal',
        fieldName: 'municipalPermit',
        expirationDate: transportista.municipalPermit.expirationDate,
      })
    }
  }

  // Check disinfection cert
  if (transportista.disinfectionCert?.expirationDate) {
    const status = getExpirationStatus(transportista.disinfectionCert.expirationDate)
    if (status === 'expired' || status === 'critical') {
      documents.push({
        key: DOCUMENT_TYPES.DISINFECTION_CERT as DocumentType,
        label: 'Certificado de Desinfección',
        fieldName: 'disinfectionCert',
        expirationDate: transportista.disinfectionCert.expirationDate,
      })
    }
  }

  return documents
}

export function ExpiredDocumentsFormPage() {
  const { uniqueLink } = useParams<{ uniqueLink: string }>()
  const { data: transportista, isLoading: loadingTransportista } = useTransportistaByUniqueLink(uniqueLink)
  const updateTransportista = useUpdateTransportista()

  const [idInput, setIdInput] = useState('')
  const [isVerified, setIsVerified] = useState(false)
  const [showIntro, setShowIntro] = useState(true)
  const [currentStep, setCurrentStep] = useState(0)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, string | null>>({})
  const [expirationDates, setExpirationDates] = useState<Record<string, string>>({})

  // Get expired documents
  const expiredDocuments = useMemo(() => {
    if (!transportista) return []
    return getExpiredDocuments(transportista)
  }, [transportista])

  const currentDoc = expiredDocuments[currentStep]
  const progress = expiredDocuments.length > 0 ? ((currentStep + 1) / expiredDocuments.length) * 100 : 0

  // Get current URL for main document
  const getCurrentUrl = useCallback((isBack = false): string | undefined => {
    if (!currentDoc) return undefined
    const key = isBack && currentDoc.backKey ? currentDoc.backKey : currentDoc.key
    if (key in uploadedFiles) {
      return uploadedFiles[key] || undefined
    }
    return undefined
  }, [currentDoc, uploadedFiles])

  // Get current expiration date
  const getCurrentExpiration = useCallback((): string => {
    if (!currentDoc) return ''
    return expirationDates[currentDoc.key] || ''
  }, [currentDoc, expirationDates])

  // Check if current step is complete
  const isStepComplete = useMemo((): boolean => {
    if (!currentDoc) return false

    const hasMain = !!getCurrentUrl(false)
    const hasExpiration = !!getCurrentExpiration()

    if (currentDoc.hasBack) {
      const hasBack = !!getCurrentUrl(true)
      return hasMain && hasBack && hasExpiration
    }

    return hasMain && hasExpiration
  }, [currentDoc, getCurrentUrl, getCurrentExpiration])

  const verifyId = () => {
    if (!transportista) return

    if (idInput === transportista.idDocument.number) {
      setIsVerified(true)
      toast.success('DNI verificado correctamente')
    } else {
      toast.error('El DNI no coincide con el registro')
    }
  }

  const handleFileUpload = useCallback(
    async (files: File[], isBack = false) => {
      if (!transportista || !currentDoc) return

      setIsUploading(true)

      try {
        const file = files[0]
        if (file.size > MAX_FILE_SIZE) {
          toast.error('El archivo es muy grande. Máximo 10MB.')
          return
        }

        const compressedFile = await compressImage(file)
        const key = isBack && currentDoc.backKey ? currentDoc.backKey : currentDoc.key

        // Get the current URL to delete the previous file
        const previousUrl = getCurrentUrl(isBack)
        const url = await uploadFile(transportista.id, key, compressedFile, undefined, previousUrl)

        setUploadedFiles((prev) => ({
          ...prev,
          [key]: url,
        }))
        toast.success('Documento subido')
      } catch (error) {
        console.error('Error uploading file:', error)
        toast.error('Error al subir el archivo')
      } finally {
        setIsUploading(false)
      }
    },
    [transportista, currentDoc, getCurrentUrl]
  )

  const handleRemoveFile = useCallback((isBack = false) => {
    if (!currentDoc) return

    const key = isBack && currentDoc.backKey ? currentDoc.backKey : currentDoc.key
    setUploadedFiles((prev) => ({
      ...prev,
      [key]: null,
    }))
    toast.success('Documento eliminado')
  }, [currentDoc])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (files) => handleFileUpload(files),
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.webp'],
      'application/pdf': ['.pdf'],
    },
    multiple: false,
    disabled: isUploading,
  })

  const saveStep = async () => {
    if (!transportista || !currentDoc) return

    setIsUploading(true)

    try {
      const mainUrl = getCurrentUrl(false)
      const backUrl = getCurrentUrl(true)
      const expDate = getCurrentExpiration()

      const updates: Record<string, unknown> = {
        [currentDoc.fieldName]: {
          url: mainUrl,
          ...(currentDoc.hasBack ? { backUrl } : {}),
          expirationDate: Timestamp.fromDate(new Date(expDate)),
        },
      }

      await updateTransportista.mutateAsync({
        id: transportista.id,
        data: updates,
      })

      // Move to next step or finish
      if (currentStep < expiredDocuments.length - 1) {
        setCurrentStep((prev) => prev + 1)
        setUploadedFiles({})
        toast.success('Documento actualizado')
      } else {
        setCurrentStep(expiredDocuments.length) // Mark as finished
        toast.success('Documentación actualizada exitosamente')
      }
    } catch (error) {
      console.error('Error saving:', error)
      toast.error('Error al guardar')
    } finally {
      setIsUploading(false)
    }
  }

  // Loading state
  if (loadingTransportista) {
    return (
      <div className="min-h-screen bg-moove-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  // Invalid link
  if (!transportista) {
    return (
      <div className="min-h-screen bg-moove-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <X className="h-12 w-12 mx-auto mb-4 text-destructive" />
            <h2 className="text-xl font-semibold mb-2">Link Inválido</h2>
            <p className="text-muted-foreground">
              El link que intentas acceder no es válido o ha expirado.
              Contacta a tu administrador.
            </p>
          </CardContent>
        </Card>
        <Toaster position="top-right" />
      </div>
    )
  }

  // ID verification
  if (!isVerified) {
    return (
      <div className="min-h-screen bg-moove-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4">
              <h1 className="text-3xl font-bold text-primary">MOOVE</h1>
              <p className="text-xs text-muted-foreground">LOGÍSTICA</p>
            </div>
            <CardTitle>Verificación de Identidad</CardTitle>
            <CardDescription>
              Ingresa tu DNI para actualizar tu documentación vencida
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center mb-4">
              <p className="text-sm text-muted-foreground">Hola,</p>
              <p className="text-lg font-semibold">
                {transportista.firstName} {transportista.lastName}
              </p>
            </div>
            <div className="space-y-2">
              <Label>Número de DNI</Label>
              <Input
                placeholder="Ingresa tu DNI"
                value={idInput}
                onChange={(e) => setIdInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && verifyId()}
              />
            </div>
            <Button className="w-full" onClick={verifyId}>
              Verificar
            </Button>
          </CardContent>
        </Card>
        <Toaster position="top-right" />
      </div>
    )
  }

  // No expired documents
  if (expiredDocuments.length === 0) {
    return (
      <div className="min-h-screen bg-moove-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <CheckCircle className="h-16 w-16 mx-auto mb-4 text-primary" />
            <h2 className="text-2xl font-semibold mb-2">Todo en orden</h2>
            <p className="text-muted-foreground">
              No tienes documentación vencida o por vencer.
              ¡Tu documentación está al día!
            </p>
          </CardContent>
        </Card>
        <Toaster position="top-right" />
      </div>
    )
  }

  // Intro screen showing expired documents
  if (showIntro) {
    return (
      <div className="min-h-screen bg-moove-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4">
              <AlertTriangle className="h-16 w-16 text-warning mx-auto" />
            </div>
            <CardTitle>Documentación por Actualizar</CardTitle>
            <CardDescription>
              Los siguientes documentos necesitan ser renovados
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              {expiredDocuments.map((doc) => (
                <div
                  key={doc.key}
                  className="flex items-center justify-between p-3 rounded-lg bg-moove-surface border border-moove-border"
                >
                  <div>
                    <p className="font-medium">{doc.label}</p>
                    <p className="text-xs text-muted-foreground">
                      Vencimiento: {formatDate(doc.expirationDate)}
                    </p>
                  </div>
                  <Badge variant={getExpirationStatus(doc.expirationDate) === 'expired' ? 'danger' : 'warning'}>
                    {getStatusLabel(getExpirationStatus(doc.expirationDate))}
                  </Badge>
                </div>
              ))}
            </div>

            <Button className="w-full" onClick={() => setShowIntro(false)}>
              Comenzar Actualización
            </Button>
          </CardContent>
        </Card>
        <Toaster position="top-right" />
      </div>
    )
  }

  // Completion screen
  if (currentStep >= expiredDocuments.length) {
    return (
      <div className="min-h-screen bg-moove-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <CheckCircle className="h-16 w-16 mx-auto mb-4 text-primary" />
            <h2 className="text-2xl font-semibold mb-2">Actualización Completada</h2>
            <p className="text-muted-foreground">
              Has actualizado exitosamente toda tu documentación vencida.
              Tu administrador revisará los documentos.
            </p>
          </CardContent>
        </Card>
        <Toaster position="top-right" />
      </div>
    )
  }

  const mainUrl = getCurrentUrl(false)
  const backUrl = getCurrentUrl(true)

  return (
    <div className="min-h-screen bg-moove-background p-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-2xl font-bold text-primary">MOOVE</h1>
          <p className="text-sm text-muted-foreground">Actualización de Documentación Vencida</p>
        </div>

        {/* Progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Documento {currentStep + 1} de {expiredDocuments.length}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} />
        </div>

        {/* Current document */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>{currentDoc.label}</CardTitle>
              <Badge variant="danger">
                {getStatusLabel(getExpirationStatus(currentDoc.expirationDate))}
              </Badge>
            </div>
            <CardDescription>
              Vencimiento anterior: {formatDate(currentDoc.expirationDate)}
              <br />
              {currentDoc.hasBack
                ? 'Sube el frente y dorso del nuevo documento'
                : 'Sube el nuevo documento'} e indica la nueva fecha de vencimiento
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Upload area - front/main */}
            <div>
              {currentDoc.hasBack && (
                <Label className="mb-2 block">Frente</Label>
              )}

              {mainUrl ? (
                <div className="rounded-lg border border-moove-border bg-moove-surface p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-primary">Documento cargado</span>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => window.open(mainUrl, '_blank')}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive"
                        onClick={() => handleRemoveFile(false)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  {mainUrl.match(/\.(jpg|jpeg|png|webp|gif)(\?|$)/i) && (
                    <img
                      src={mainUrl}
                      alt={currentDoc.label}
                      className="max-h-48 rounded-lg object-contain mx-auto"
                    />
                  )}
                </div>
              ) : (
                <div
                  {...getRootProps()}
                  className={cn(
                    'rounded-lg border-2 border-dashed p-8 text-center cursor-pointer transition-colors',
                    isDragActive ? 'border-primary bg-primary/5' : 'border-moove-border hover:border-primary/50',
                    isUploading && 'pointer-events-none opacity-50'
                  )}
                >
                  <input {...getInputProps()} />
                  {isUploading ? (
                    <Loader2 className="h-10 w-10 animate-spin mx-auto text-primary" />
                  ) : (
                    <>
                      <Camera className="h-10 w-10 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-muted-foreground">
                        Toca para tomar foto o seleccionar archivo
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Upload area - back */}
            {currentDoc.hasBack && currentDoc.backKey && (
              <div>
                <Label className="mb-2 block">Dorso</Label>
                {backUrl ? (
                  <div className="rounded-lg border border-moove-border bg-moove-surface p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium text-primary">Documento cargado</span>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => window.open(backUrl, '_blank')}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive"
                          onClick={() => handleRemoveFile(true)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    {backUrl.match(/\.(jpg|jpeg|png|webp|gif)(\?|$)/i) && (
                      <img
                        src={backUrl}
                        alt={`${currentDoc.label} - Dorso`}
                        className="max-h-48 rounded-lg object-contain mx-auto"
                      />
                    )}
                  </div>
                ) : (
                  <div
                    className={cn(
                      'rounded-lg border-2 border-dashed p-8 text-center cursor-pointer transition-colors',
                      'border-moove-border hover:border-primary/50',
                      isUploading && 'pointer-events-none opacity-50'
                    )}
                    onClick={() => {
                      const input = document.createElement('input')
                      input.type = 'file'
                      input.accept = 'image/*,application/pdf'
                      input.onchange = (e) => {
                        const files = (e.target as HTMLInputElement).files
                        if (files) handleFileUpload(Array.from(files), true)
                      }
                      input.click()
                    }}
                  >
                    <Camera className="h-10 w-10 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-muted-foreground">
                      Toca para tomar foto del dorso
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Expiration date */}
            <div className="space-y-2">
              <Label>
                Nueva Fecha de Vencimiento <span className="text-destructive">*</span>
              </Label>
              <Input
                type="date"
                value={getCurrentExpiration()}
                onChange={(e) =>
                  setExpirationDates((prev) => ({
                    ...prev,
                    [currentDoc.key]: e.target.value,
                  }))
                }
                required
              />
            </div>

            {/* Actions */}
            <div className="flex gap-4">
              {currentStep > 0 && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setCurrentStep((prev) => prev - 1)
                    setUploadedFiles({})
                  }}
                  disabled={isUploading}
                >
                  Anterior
                </Button>
              )}
              <Button
                className="flex-1"
                onClick={saveStep}
                disabled={isUploading || !isStepComplete}
              >
                {isUploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : currentStep === expiredDocuments.length - 1 ? (
                  'Finalizar'
                ) : (
                  'Siguiente'
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1f1f1f',
            border: '1px solid #2a2a2a',
            color: '#fff',
          },
          classNames: {
            success: 'bg-green-900/90 border-green-700 text-green-100',
            error: 'bg-red-900/90 border-red-700 text-red-100',
          },
        }}
      />
    </div>
  )
}
