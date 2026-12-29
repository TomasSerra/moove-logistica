import { useEffect, useRef, useState } from 'react'
import { Camera, CameraOff, Check, Crop, ImageOff, Images, RotateCcw, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { FrameId } from '@/lib/image-frame'
import { CameraCapture } from './CameraCapture'
import { FullscreenDialog } from './FullscreenDialog'
import { ImageAdjuster } from './ImageAdjuster'
import { onBlack } from './styles'

export interface CaptureDialogProps {
  /** For example "DNI, frente". */
  title: string
  frames: FrameId[]
  /** Photo to adjust. Without it, the camera opens. */
  file?: File
  allowPdf?: boolean
  onDone: (file: File) => void
  onClose: () => void
}

type Step =
  | { name: 'camera' }
  | { name: 'review'; file: File; url: string; full: File; isSmall: boolean }
  | { name: 'adjust'; url: string }
  | { name: 'problem'; reason: 'denied' | 'no-camera' | 'bad-image' }

const PROBLEMS = {
  denied: {
    icon: CameraOff,
    title: 'No tenemos permiso para usar la cámara',
    text: 'Puedes sacar la foto con la cámara de tu teléfono y encuadrarla después.',
  },
  'no-camera': {
    icon: CameraOff,
    title: 'No pudimos abrir la cámara',
    text: 'Puedes sacar la foto con la cámara de tu teléfono y encuadrarla después.',
  },
  'bad-image': {
    icon: ImageOff,
    title: 'No pudimos abrir esa imagen',
    text: 'Prueba con otra foto en formato JPG, PNG o WebP.',
  },
}

export default function CaptureDialog({ title, frames, file, allowPdf, onDone, onClose }: CaptureDialogProps) {
  const [frame, setFrame] = useState(frames[0])
  const [step, setStep] = useState<Step>(() =>
    file ? { name: 'adjust', url: URL.createObjectURL(file) } : { name: 'camera' }
  )
  const pickRef = useRef<HTMLInputElement>(null)
  const nativeCameraRef = useRef<HTMLInputElement>(null)

  const url = 'url' in step ? step.url : undefined
  const revocations = useRef(new Map<string, number>())
  useEffect(() => {
    if (!url) return
    const pending = revocations.current
    // In development React unmounts and mounts again with the same URL, which is still in use.
    window.clearTimeout(pending.get(url))
    return () => void pending.set(url, window.setTimeout(() => URL.revokeObjectURL(url)))
  }, [url])

  const adjust = (image: File) => setStep({ name: 'adjust', url: URL.createObjectURL(image) })

  const take = (picked: File | undefined) => {
    if (!picked) return
    if (picked.type === 'application/pdf') {
      if (allowPdf) onDone(picked)
    } else adjust(picked)
  }

  const problem = step.name === 'problem' ? PROBLEMS[step.reason] : undefined

  return (
    <FullscreenDialog
      title={title}
      onClose={onClose}
      footer={
        step.name === 'review' ? (
          <div className="space-y-2">
            <Button type="button" size="lg" className="w-full" onClick={() => onDone(step.file)}>
              <Check />
              Usar foto
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="ghost" size="lg" className={onBlack} onClick={() => setStep({ name: 'camera' })}>
                <RotateCcw />
                Repetir
              </Button>
              <Button type="button" variant="ghost" size="lg" className={onBlack} onClick={() => adjust(step.full)}>
                <Crop />
                Ajustar
              </Button>
            </div>
          </div>
        ) : undefined
      }
    >
      <input
        ref={pickRef}
        type="file"
        hidden
        accept={`image/png,image/jpeg,image/webp${allowPdf ? ',application/pdf' : ''}`}
        onChange={(event) => {
          take(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      <input
        ref={nativeCameraRef}
        type="file"
        hidden
        accept="image/*"
        capture={frame === 'face' ? 'user' : 'environment'}
        onChange={(event) => {
          take(event.target.files?.[0])
          event.target.value = ''
        }}
      />

      {step.name === 'camera' && (
        <CameraCapture
          frames={frames}
          frame={frame}
          onFrameChange={setFrame}
          onPickFile={() => pickRef.current?.click()}
          onUnavailable={(denied) => setStep({ name: 'problem', reason: denied ? 'denied' : 'no-camera' })}
          onShot={({ cropped, full, isSmall }) =>
            setStep({ name: 'review', file: cropped, url: URL.createObjectURL(cropped), full, isSmall })
          }
        />
      )}

      {step.name === 'review' && (
        <div className="flex h-full flex-col items-center justify-center gap-5 px-4">
          <img src={step.url} alt="Foto que sacaste" className="min-h-0 max-w-full rounded-2xl object-contain" />
          <div role="status" className="text-center">
            <p className="text-lg font-semibold">{frame === 'face' || frame === 'vehicle' ? '¿Se ve bien?' : '¿Se lee bien?'}</p>
            {step.isSmall && (
              <p className="mt-1 flex items-center gap-2 text-sm">
                <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
                Puede verse borrosa. Prueba a acercarte más.
              </p>
            )}
          </div>
        </div>
      )}

      {step.name === 'adjust' && (
        <ImageAdjuster
          key={step.url}
          url={step.url}
          frames={frames}
          frame={frame}
          onFrameChange={setFrame}
          onDone={onDone}
          onError={() => setStep({ name: 'problem', reason: 'bad-image' })}
        />
      )}

      {problem && (
        <div role="alert" className="mx-auto flex h-full max-w-sm flex-col items-center justify-center gap-3 px-6 text-center">
          <problem.icon className="size-10" strokeWidth={1.5} aria-hidden="true" />
          <h3 className="text-xl font-semibold">{problem.title}</h3>
          <p className="text-white/75">{problem.text}</p>
          <Button type="button" size="lg" className="mt-4 w-full" onClick={() => nativeCameraRef.current?.click()}>
            <Camera />
            Abrir cámara del teléfono
          </Button>
          <Button type="button" variant="ghost" size="lg" className={`w-full ${onBlack}`} onClick={() => pickRef.current?.click()}>
            <Images />
            Elegir archivo
          </Button>
        </div>
      )}
    </FullscreenDialog>
  )
}
