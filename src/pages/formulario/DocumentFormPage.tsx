import { useState, useCallback, useEffect, useMemo } from 'react'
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
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'
import { useTransportistaByUniqueLink, useUpdateTransportista } from '@/hooks/useTransportistas'
import { compressImage } from '@/lib/compression'
import { uploadFile, uploadMultipleFiles } from '@/lib/firebase/storage'
import { DOCUMENT_TYPES, MAX_FILE_SIZE } from '@/config/constants'
import type { DocumentType, Transportista } from '@/types/transportista'

interface StepDocument {
  key: DocumentType
  label: string
  hasBack?: boolean
  backKey?: DocumentType
  hasExpiration?: boolean
  multiple?: boolean
  maxFiles?: number
}

const STEPS: StepDocument[] = [
  { key: DOCUMENT_TYPES.PHOTO as DocumentType, label: 'Foto de Perfil' },
  { key: DOCUMENT_TYPES.ID_FRONT as DocumentType, label: 'DNI', hasBack: true, backKey: DOCUMENT_TYPES.ID_BACK as DocumentType },
  {
    key: DOCUMENT_TYPES.DRIVER_LICENSE as DocumentType,
    label: 'Registro de Conducir',
    hasBack: true,
    backKey: DOCUMENT_TYPES.DRIVER_LICENSE_BACK as DocumentType,
    hasExpiration: true,
  },
  { key: DOCUMENT_TYPES.VEHICLE_INSPECTION as DocumentType, label: 'VTV', hasExpiration: true },
  { key: DOCUMENT_TYPES.INSURANCE_POLICY as DocumentType, label: 'Póliza de Seguro', hasExpiration: true },
  { key: DOCUMENT_TYPES.VEHICLE_REGISTRATION as DocumentType, label: 'Cédula Verde', hasBack: true, backKey: DOCUMENT_TYPES.VEHICLE_REGISTRATION_BACK as DocumentType },
  { key: DOCUMENT_TYPES.SENASA as DocumentType, label: 'SENASA', hasExpiration: true },
  { key: DOCUMENT_TYPES.HEALTH_CARD as DocumentType, label: 'Libreta Sanitaria', hasExpiration: true },
  { key: DOCUMENT_TYPES.MUNICIPAL_PERMIT as DocumentType, label: 'Habilitación Municipal', hasExpiration: true },
  { key: DOCUMENT_TYPES.DISINFECTION_CERT as DocumentType, label: 'Certificado de Desinfección', hasExpiration: true },
  { key: DOCUMENT_TYPES.VEHICLE as DocumentType, label: 'Imágenes del Vehículo', multiple: true, maxFiles: 5 },
]

// Helper to get existing document URL from transportista
function getExistingUrl(transportista: Transportista, step: StepDocument, isBack = false): string | undefined {
  const key = isBack && step.backKey ? step.backKey : step.key

  switch (key) {
    case DOCUMENT_TYPES.PHOTO:
      return transportista.photoUrl
    case DOCUMENT_TYPES.ID_FRONT:
      return transportista.idDocument?.frontUrl
    case DOCUMENT_TYPES.ID_BACK:
      return transportista.idDocument?.backUrl
    case DOCUMENT_TYPES.DRIVER_LICENSE:
      return transportista.driverLicense?.url
    case DOCUMENT_TYPES.DRIVER_LICENSE_BACK:
      return transportista.driverLicense?.backUrl
    case DOCUMENT_TYPES.VEHICLE_INSPECTION:
      return transportista.vehicleInspection?.url
    case DOCUMENT_TYPES.INSURANCE_POLICY:
      return transportista.insurancePolicy?.url
    case DOCUMENT_TYPES.VEHICLE_REGISTRATION:
      return transportista.vehicleRegistration?.url
    case DOCUMENT_TYPES.VEHICLE_REGISTRATION_BACK:
      return transportista.vehicleRegistration?.backUrl
    case DOCUMENT_TYPES.SENASA:
      return transportista.senasa?.url
    case DOCUMENT_TYPES.HEALTH_CARD:
      return transportista.healthCard?.url
    case DOCUMENT_TYPES.MUNICIPAL_PERMIT:
      return transportista.municipalPermit?.url
    case DOCUMENT_TYPES.DISINFECTION_CERT:
      return transportista.disinfectionCert?.url
    default:
      return undefined
  }
}

// Helper to get existing expiration date
function getExistingExpiration(transportista: Transportista, step: StepDocument): string | undefined {
  let date: Timestamp | undefined

  switch (step.key) {
    case DOCUMENT_TYPES.DRIVER_LICENSE:
      date = transportista.driverLicense?.expirationDate
      break
    case DOCUMENT_TYPES.VEHICLE_INSPECTION:
      date = transportista.vehicleInspection?.expirationDate
      break
    case DOCUMENT_TYPES.INSURANCE_POLICY:
      date = transportista.insurancePolicy?.expirationDate
      break
    case DOCUMENT_TYPES.SENASA:
      date = transportista.senasa?.expirationDate
      break
    case DOCUMENT_TYPES.HEALTH_CARD:
      date = transportista.healthCard?.expirationDate
      break
    case DOCUMENT_TYPES.MUNICIPAL_PERMIT:
      date = transportista.municipalPermit?.expirationDate
      break
    case DOCUMENT_TYPES.DISINFECTION_CERT:
      date = transportista.disinfectionCert?.expirationDate
      break
  }

  if (date) {
    return date.toDate().toISOString().split('T')[0]
  }
  return undefined
}

// Helper to check if a step is complete based on existing data
function isStepCompleteFromData(transportista: Transportista, step: StepDocument): boolean {
  if (step.multiple) {
    return (transportista.vehicleImages?.urls?.length || 0) > 0
  }

  const hasMain = !!getExistingUrl(transportista, step)

  if (step.hasBack && step.backKey) {
    const hasBack = !!getExistingUrl(transportista, step, true)
    if (step.hasExpiration) {
      return hasMain && hasBack && !!getExistingExpiration(transportista, step)
    }
    return hasMain && hasBack
  }

  if (step.hasExpiration) {
    return hasMain && !!getExistingExpiration(transportista, step)
  }

  return hasMain
}

export function DocumentFormPage() {
  const { uniqueLink } = useParams<{ uniqueLink: string }>()
  const { data: transportista, isLoading: loadingTransportista } = useTransportistaByUniqueLink(uniqueLink)
  const updateTransportista = useUpdateTransportista()

  const [idInput, setIdInput] = useState('')
  const [isVerified, setIsVerified] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, string | null>>({})
  const [expirationDates, setExpirationDates] = useState<Record<string, string>>({})
  const [vehicleImages, setVehicleImages] = useState<string[]>([])
  const [isInitialized, setIsInitialized] = useState(false)

  const currentStepData = STEPS[currentStep]

  // Initialize form with existing data and find first incomplete step
  useEffect(() => {
    if (transportista && isVerified && !isInitialized) {
      // Initialize vehicle images from existing data
      if (transportista.vehicleImages?.urls) {
        setVehicleImages(transportista.vehicleImages.urls)
      }

      // Initialize expiration dates from existing data
      const existingDates: Record<string, string> = {}
      STEPS.forEach((step) => {
        if (step.hasExpiration) {
          const date = getExistingExpiration(transportista, step)
          if (date) {
            existingDates[step.key] = date
          }
        }
      })
      setExpirationDates(existingDates)

      // Find first incomplete step
      const firstIncompleteIndex = STEPS.findIndex(
        (step) => !isStepCompleteFromData(transportista, step)
      )

      if (firstIncompleteIndex === -1) {
        // All steps complete, go to last step
        setCurrentStep(STEPS.length - 1)
      } else {
        setCurrentStep(firstIncompleteIndex)
      }

      setIsInitialized(true)
    }
  }, [transportista, isVerified, isInitialized])

  // Get current URLs (from upload state or existing data)
  const getCurrentUrl = useCallback((isBack = false): string | undefined => {
    if (!currentStepData || !transportista) return undefined

    const key = isBack && currentStepData.backKey ? currentStepData.backKey : currentStepData.key

    // Check if we have a newly uploaded file (null means deleted)
    if (key in uploadedFiles) {
      return uploadedFiles[key] || undefined
    }

    // Fall back to existing data
    return getExistingUrl(transportista, currentStepData, isBack)
  }, [currentStepData, transportista, uploadedFiles])

  // Get current expiration date
  const getCurrentExpiration = useCallback((): string => {
    if (!currentStepData || !transportista) return ''

    // Check uploaded dates first
    if (expirationDates[currentStepData.key]) {
      return expirationDates[currentStepData.key]
    }

    // Fall back to existing data
    return getExistingExpiration(transportista, currentStepData) || ''
  }, [currentStepData, transportista, expirationDates])

  // Get current vehicle images
  const getCurrentVehicleImages = useCallback((): string[] => {
    return vehicleImages
  }, [vehicleImages])

  const progress = ((currentStep + 1) / STEPS.length) * 100

  // Check if current step is complete
  const isStepComplete = useMemo((): boolean => {
    if (!currentStepData) return false

    // Multiple files (vehicle images)
    if (currentStepData.multiple) {
      return getCurrentVehicleImages().length > 0
    }

    const hasMain = !!getCurrentUrl(false)

    // Document with front and back
    if (currentStepData.hasBack && currentStepData.backKey) {
      const hasBack = !!getCurrentUrl(true)

      // If it also has expiration (like driver license)
      if (currentStepData.hasExpiration) {
        return hasMain && hasBack && !!getCurrentExpiration()
      }

      return hasMain && hasBack
    }

    // Document with expiration only
    if (currentStepData.hasExpiration) {
      return hasMain && !!getCurrentExpiration()
    }

    // Simple document (photo, etc.)
    return hasMain
  }, [currentStepData, getCurrentUrl, getCurrentExpiration, getCurrentVehicleImages])

  // Calculate completed steps for navigation
  const completedSteps = useMemo((): boolean[] => {
    if (!transportista) return STEPS.map(() => false)

    return STEPS.map((step, index) => {
      // For current step, use the isStepComplete logic
      if (index === currentStep) return isStepComplete

      // For other steps, check existing data plus any uploads
      return isStepCompleteFromData(transportista, step)
    })
  }, [transportista, currentStep, isStepComplete])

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
      if (!transportista || !currentStepData) return

      setIsUploading(true)

      try {
        if (currentStepData.multiple) {
          // Multiple files upload (vehicle images)
          const remainingSlots = (currentStepData.maxFiles || 5) - vehicleImages.length
          const filesToUpload = files.slice(0, remainingSlots)

          const compressedFiles = await Promise.all(
            filesToUpload.map((f) => compressImage(f))
          )

          const urls = await uploadMultipleFiles(
            transportista.id,
            currentStepData.key,
            compressedFiles
          )

          setVehicleImages((prev) => [...prev, ...urls])
          toast.success(`${urls.length} imagen(es) subida(s)`)
        } else {
          // Single file upload
          const file = files[0]
          if (file.size > MAX_FILE_SIZE) {
            toast.error('El archivo es muy grande. Máximo 10MB.')
            return
          }

          const compressedFile = await compressImage(file)
          const key = isBack && currentStepData.backKey ? currentStepData.backKey : currentStepData.key

          // Get the current URL to delete the previous file
          const previousUrl = getCurrentUrl(isBack)
          const url = await uploadFile(transportista.id, key, compressedFile, undefined, previousUrl)

          setUploadedFiles((prev) => ({
            ...prev,
            [key]: url,
          }))
          toast.success('Documento subido')
        }
      } catch (error) {
        console.error('Error uploading file:', error)
        toast.error('Error al subir el archivo')
      } finally {
        setIsUploading(false)
      }
    },
    [transportista, currentStepData, vehicleImages.length, getCurrentUrl]
  )

  const handleRemoveFile = useCallback((isBack = false) => {
    if (!currentStepData) return

    const key = isBack && currentStepData.backKey ? currentStepData.backKey : currentStepData.key
    setUploadedFiles((prev) => ({
      ...prev,
      [key]: null, // null indicates deleted
    }))
    toast.success('Documento eliminado')
  }, [currentStepData])

  const handleRemoveVehicleImage = useCallback((index: number) => {
    setVehicleImages((prev) => prev.filter((_, i) => i !== index))
    toast.success('Imagen eliminada')
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (files) => handleFileUpload(files),
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.webp'],
      'application/pdf': ['.pdf'],
    },
    multiple: currentStepData?.multiple,
    disabled: isUploading,
  })

  const saveStep = async () => {
    if (!transportista || !currentStepData) return

    setIsUploading(true)

    try {
      const updates: Record<string, unknown> = {}

      if (currentStepData.key === DOCUMENT_TYPES.PHOTO) {
        const url = getCurrentUrl()
        if (url) {
          updates.photoUrl = url
        }
      } else if (currentStepData.key === DOCUMENT_TYPES.ID_FRONT) {
        const frontUrl = getCurrentUrl(false)
        const backUrl = getCurrentUrl(true)
        if (frontUrl || backUrl) {
          updates['idDocument.frontUrl'] = frontUrl || transportista.idDocument?.frontUrl
          updates['idDocument.backUrl'] = backUrl || transportista.idDocument?.backUrl
        }
      } else if (currentStepData.key === DOCUMENT_TYPES.VEHICLE) {
        if (vehicleImages.length > 0) {
          updates.vehicleImages = { urls: vehicleImages }
        }
      } else if (currentStepData.key === DOCUMENT_TYPES.VEHICLE_REGISTRATION) {
        const frontUrl = getCurrentUrl(false)
        const backUrl = getCurrentUrl(true)
        if (frontUrl || backUrl) {
          updates.vehicleRegistration = {
            url: frontUrl,
            backUrl: backUrl,
          }
        }
      } else if (currentStepData.key === DOCUMENT_TYPES.DRIVER_LICENSE) {
        const frontUrl = getCurrentUrl(false)
        const backUrl = getCurrentUrl(true)
        const expDate = getCurrentExpiration()
        if (frontUrl || expDate) {
          updates.driverLicense = {
            url: frontUrl,
            backUrl: backUrl,
            expirationDate: expDate
              ? Timestamp.fromDate(new Date(expDate))
              : null,
          }
        }
      } else {
        // Documents with expiration
        const fieldMap: Record<string, string> = {
          [DOCUMENT_TYPES.VEHICLE_INSPECTION]: 'vehicleInspection',
          [DOCUMENT_TYPES.INSURANCE_POLICY]: 'insurancePolicy',
          [DOCUMENT_TYPES.SENASA]: 'senasa',
          [DOCUMENT_TYPES.HEALTH_CARD]: 'healthCard',
          [DOCUMENT_TYPES.MUNICIPAL_PERMIT]: 'municipalPermit',
          [DOCUMENT_TYPES.DISINFECTION_CERT]: 'disinfectionCert',
        }

        const fieldName = fieldMap[currentStepData.key]
        const url = getCurrentUrl()
        const expDate = getCurrentExpiration()

        if (fieldName && (url || expDate)) {
          updates[fieldName] = {
            url: url,
            expirationDate: expDate
              ? Timestamp.fromDate(new Date(expDate))
              : null,
          }
        }
      }

      if (Object.keys(updates).length > 0) {
        await updateTransportista.mutateAsync({
          id: transportista.id,
          data: updates,
        })
      }

      // Move to next step or finish
      if (currentStep < STEPS.length - 1) {
        setCurrentStep((prev) => prev + 1)
        setUploadedFiles({}) // Clear uploaded files state for new step
        toast.success('Paso completado')
      } else {
        setCurrentStep(STEPS.length) // Mark as finished
        toast.success('Documentación actualizada exitosamente')
      }
    } catch (error) {
      console.error('Error saving:', error)
      toast.error('Error al guardar')
    } finally {
      setIsUploading(false)
    }
  }

  const goToStep = (stepIndex: number) => {
    setUploadedFiles({}) // Clear temp uploads
    setCurrentStep(stepIndex)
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
              Ingresa tu DNI para acceder al formulario de documentación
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

  // Completion screen
  if (currentStep >= STEPS.length) {
    return (
      <div className="min-h-screen bg-moove-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <CheckCircle className="h-16 w-16 mx-auto mb-4 text-primary" />
            <h2 className="text-2xl font-semibold mb-2">Proceso Completado</h2>
            <p className="text-muted-foreground mb-4">
              Has completado exitosamente la carga de tu documentación.
              Tu administrador revisará los documentos.
            </p>
            <Button
              variant="outline"
              onClick={() => setCurrentStep(0)}
            >
              Revisar documentación
            </Button>
          </CardContent>
        </Card>
        <Toaster position="top-right" />
      </div>
    )
  }

  const mainUrl = getCurrentUrl(false)
  const backUrl = getCurrentUrl(true)
  const currentVehicleImages = getCurrentVehicleImages()

  return (
    <div className="min-h-screen bg-moove-background p-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-2xl font-bold text-primary">MOOVE</h1>
          <p className="text-sm text-muted-foreground">Actualización de Documentación</p>
        </div>

        {/* Progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Paso {currentStep + 1} de {STEPS.length}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} />
        </div>

        {/* Step navigation */}
        <div className="flex flex-wrap gap-2 justify-center">
          {STEPS.map((step, index) => (
            <button
              key={step.key}
              onClick={() => goToStep(index)}
              className={cn(
                'w-8 h-8 rounded-full text-xs font-medium transition-colors',
                index === currentStep
                  ? 'bg-primary text-primary-foreground'
                  : completedSteps[index]
                  ? 'bg-primary/20 text-primary hover:bg-primary/30'
                  : 'bg-moove-surface text-muted-foreground hover:bg-moove-border'
              )}
            >
              {completedSteps[index] ? '✓' : index + 1}
            </button>
          ))}
        </div>

        {/* Current step */}
        <Card>
          <CardHeader>
            <CardTitle>{currentStepData.label}</CardTitle>
            <CardDescription>
              {currentStepData.multiple
                ? `Sube al menos 1 imagen (máximo ${currentStepData.maxFiles})`
                : currentStepData.hasBack
                ? 'Sube el frente y dorso del documento (obligatorio)'
                : currentStepData.hasExpiration
                ? 'Sube el documento e indica la fecha de vencimiento (obligatorio)'
                : 'Sube el documento (obligatorio)'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Upload area - front/main */}
            <div>
              {!currentStepData.multiple && currentStepData.hasBack && (
                <Label className="mb-2 block">Frente</Label>
              )}

              {mainUrl ? (
                // Preview of uploaded file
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
                      alt={currentStepData.label}
                      className="max-h-48 rounded-lg object-contain mx-auto"
                    />
                  )}
                </div>
              ) : (
                // Upload dropzone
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
            {currentStepData.hasBack && currentStepData.backKey && (
              <div>
                <Label className="mb-2 block">Dorso</Label>
                {backUrl ? (
                  // Preview of uploaded back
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
                        alt={`${currentStepData.label} - Dorso`}
                        className="max-h-48 rounded-lg object-contain mx-auto"
                      />
                    )}
                  </div>
                ) : (
                  // Upload dropzone for back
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

            {/* Vehicle images with previews */}
            {currentStepData.multiple && (
              <>
                {currentVehicleImages.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {currentVehicleImages.map((url, i) => (
                      <div key={i} className="relative group">
                        <img
                          src={url}
                          alt={`Vehículo ${i + 1}`}
                          className="w-full h-24 object-cover rounded-lg border border-moove-border"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-white hover:bg-white/20"
                            onClick={() => window.open(url, '_blank')}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-white hover:bg-white/20"
                            onClick={() => handleRemoveVehicleImage(i)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {currentVehicleImages.length < (currentStepData.maxFiles || 5) && (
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
                          Agregar más imágenes ({currentVehicleImages.length}/{currentStepData.maxFiles})
                        </p>
                      </>
                    )}
                  </div>
                )}
              </>
            )}

            {/* Expiration date */}
            {currentStepData.hasExpiration && (
              <div className="space-y-2">
                <Label>
                  Fecha de Vencimiento <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="date"
                  value={getCurrentExpiration()}
                  onChange={(e) =>
                    setExpirationDates((prev) => ({
                      ...prev,
                      [currentStepData.key]: e.target.value,
                    }))
                  }
                  required
                />
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-4">
              {currentStep > 0 && (
                <Button
                  variant="outline"
                  onClick={() => goToStep(currentStep - 1)}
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
                ) : currentStep === STEPS.length - 1 ? (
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
