import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { X, Loader2, Eye, Plus } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { compressImages } from '@/lib/compression'
import { uploadMultipleFiles } from '@/lib/firebase/storage'
import { MAX_FILE_SIZE } from '@/config/constants'
import type { DocumentType } from '@/types/transportista'

interface MultipleImageUploaderProps {
  transportistaId: string
  documentType: DocumentType
  currentUrls: string[]
  label: string
  onUploadComplete: (urls: string[]) => void
  maxFiles?: number
}

export function MultipleImageUploader({
  transportistaId,
  documentType,
  currentUrls,
  label,
  onUploadComplete,
  maxFiles = 5,
}: MultipleImageUploaderProps) {
  const [isUploading, setIsUploading] = useState(false)

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return

      const remainingSlots = maxFiles - currentUrls.length
      if (remainingSlots <= 0) {
        toast.error(`Máximo ${maxFiles} imágenes permitidas`)
        return
      }

      const filesToUpload = acceptedFiles.slice(0, remainingSlots)
      const oversizedFiles = filesToUpload.filter((f) => f.size > MAX_FILE_SIZE)

      if (oversizedFiles.length > 0) {
        toast.error('Algunos archivos son muy grandes. Máximo 10MB cada uno.')
        return
      }

      setIsUploading(true)

      try {
        const compressedFiles = await compressImages(filesToUpload)
        const newUrls = await uploadMultipleFiles(
          transportistaId,
          documentType,
          compressedFiles
        )
        onUploadComplete([...currentUrls, ...newUrls])
        toast.success(`${newUrls.length} imagen(es) subida(s) exitosamente`)
      } catch (error) {
        console.error('Error uploading files:', error)
        toast.error('Error al subir las imágenes')
      } finally {
        setIsUploading(false)
      }
    },
    [transportistaId, documentType, currentUrls, maxFiles, onUploadComplete]
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.webp'],
    },
    disabled: isUploading || currentUrls.length >= maxFiles,
  })

  const removeImage = (index: number) => {
    const newUrls = currentUrls.filter((_, i) => i !== index)
    onUploadComplete(newUrls)
  }

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">{label}</label>
      <p className="text-xs text-muted-foreground">
        {currentUrls.length}/{maxFiles} imágenes
      </p>

      {/* Current images grid */}
      {currentUrls.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-4">
          {currentUrls.map((url, index) => (
            <div key={index} className="relative group">
              <img
                src={url}
                alt={`${label} ${index + 1}`}
                className="w-full h-32 object-cover rounded-lg border border-moove-border"
              />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:text-white hover:bg-white/20"
                  onClick={() => window.open(url, '_blank')}
                >
                  <Eye className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:text-white hover:bg-white/20"
                  onClick={() => removeImage(index)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload area */}
      {currentUrls.length < maxFiles && (
        <div
          {...getRootProps()}
          className={cn(
            'rounded-lg border-2 border-dashed p-6 text-center cursor-pointer transition-colors',
            isDragActive
              ? 'border-primary bg-primary/5'
              : 'border-moove-border hover:border-primary/50',
            isUploading && 'pointer-events-none opacity-50'
          )}
        >
          <input {...getInputProps()} />

          {isUploading ? (
            <div className="flex flex-col items-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
              <p className="text-sm text-muted-foreground">Subiendo...</p>
            </div>
          ) : (
            <>
              <Plus className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {isDragActive
                  ? 'Suelta las imágenes aquí'
                  : 'Arrastra imágenes o haz click para seleccionar'}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Puedes seleccionar varias imágenes (máx. 10MB cada una)
              </p>
            </>
          )}
        </div>
      )}
    </div>
  )
}
