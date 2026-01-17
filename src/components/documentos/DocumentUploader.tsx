import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, X, FileImage, Loader2, Eye } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { compressImage, isImageFile } from '@/lib/compression'
import { uploadFile } from '@/lib/firebase/storage'
import { MAX_FILE_SIZE } from '@/config/constants'
import type { DocumentType } from '@/types/transportista'

interface DocumentUploaderProps {
  transportistaId: string
  documentType: DocumentType
  currentUrl?: string
  label: string
  onUploadComplete: (url: string) => void
  onRemove?: () => void
  accept?: Record<string, string[]>
}

export function DocumentUploader({
  transportistaId,
  documentType,
  currentUrl,
  label,
  onUploadComplete,
  onRemove,
  accept = {
    'image/*': ['.png', '.jpg', '.jpeg', '.webp'],
    'application/pdf': ['.pdf'],
  },
}: DocumentUploaderProps) {
  const [isUploading, setIsUploading] = useState(false)

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return

      const file = acceptedFiles[0]

      if (file.size > MAX_FILE_SIZE) {
        toast.error('El archivo es muy grande. Máximo 10MB.')
        return
      }

      setIsUploading(true)

      try {
        let fileToUpload = file

        // Compress if it's an image
        if (isImageFile(file)) {
          fileToUpload = await compressImage(file)
        }

        // Upload to Firebase Storage (will delete previous file if exists)
        const url = await uploadFile(transportistaId, documentType, fileToUpload, undefined, currentUrl)
        onUploadComplete(url)
        toast.success('Documento subido exitosamente')
      } catch (error) {
        console.error('Error uploading file:', error)
        toast.error('Error al subir el documento')
      } finally {
        setIsUploading(false)
      }
    },
    [transportistaId, documentType, onUploadComplete, currentUrl]
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    maxFiles: 1,
    disabled: isUploading,
  })

  const handleRemove = () => {
    if (onRemove) {
      onRemove()
    }
  }

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">{label}</label>

      {currentUrl ? (
        <div className="rounded-lg border border-moove-border bg-moove-surface overflow-hidden">
          {/* Preview image - always visible */}
          {currentUrl.match(/\.(jpg|jpeg|png|webp|gif)(\?|$)/i) ? (
            <div className="relative group">
              <img
                src={currentUrl}
                alt={label}
                className="w-full h-48 object-contain bg-black/5"
              />
              {/* Hover overlay */}
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-white/20"
                  onClick={() => window.open(currentUrl, '_blank')}
                >
                  <Eye className="h-5 w-5" />
                </Button>
                <div
                  {...getRootProps()}
                  className="cursor-pointer"
                >
                  <input {...getInputProps()} />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-white hover:bg-white/20"
                    type="button"
                  >
                    <Upload className="h-5 w-5" />
                  </Button>
                </div>
                {onRemove && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleRemove}
                    className="text-white hover:bg-white/20"
                  >
                    <X className="h-5 w-5" />
                  </Button>
                )}
              </div>
            </div>
          ) : (
            // PDF or other file type
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FileImage className="h-8 w-8 text-primary" />
                  <div>
                    <p className="text-sm font-medium">Documento cargado</p>
                    <p className="text-xs text-muted-foreground">PDF</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => window.open(currentUrl, '_blank')}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <div {...getRootProps()}>
                    <input {...getInputProps()} />
                    <Button variant="ghost" size="icon" type="button">
                      <Upload className="h-4 w-4" />
                    </Button>
                  </div>
                  {onRemove && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleRemove}
                      className="text-destructive"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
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
              <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {isDragActive
                  ? 'Suelta el archivo aquí'
                  : 'Arrastra un archivo o haz click para seleccionar'}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Imágenes o PDF (máx. 10MB)
              </p>
            </>
          )}
        </div>
      )}
    </div>
  )
}
