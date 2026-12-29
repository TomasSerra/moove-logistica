import { useEffect, useRef, useState } from 'react'
import { Images, LoaderCircle } from 'lucide-react'
import { FRAMES, cropToFile, fitFrame, frameToSource, type FrameId, type Size } from '@/lib/image-frame'
import { cn } from '@/lib/utils'
import { FrameToggle } from './FrameToggle'

export interface Shot {
  /** What was inside the frame. */
  cropped: File
  /** Everything the camera saw, in case the carrier wants to adjust it. */
  full: File
  isSmall: boolean
}

interface CameraCaptureProps {
  frames: FrameId[]
  frame: FrameId
  onFrameChange: (frame: FrameId) => void
  onShot: (shot: Shot) => void
  onPickFile: () => void
  /** No camera, no permission, or a browser that does not support it. */
  onUnavailable: (denied: boolean) => void
}

const HINTS: Record<FrameId, string> = {
  card: 'Ubica la tarjeta dentro del recuadro',
  page: 'Ubica la hoja completa dentro del recuadro',
  face: 'Ubica tu cara dentro del óvalo',
  vehicle: 'Que el vehículo entre completo en el recuadro',
}

export function CameraCapture({ frames, frame, onFrameChange, onShot, onPickFile, onUnavailable }: CameraCaptureProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [viewport, setViewport] = useState<Size>({ width: 0, height: 0 })
  const [ready, setReady] = useState(false)
  const [taking, setTaking] = useState(false)
  const selfie = frame === 'face'

  useEffect(() => {
    const element = viewportRef.current
    if (!element) return
    const observer = new ResizeObserver(([{ contentRect }]) =>
      setViewport({ width: contentRect.width, height: contentRect.height })
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const reportUnavailable = useRef(onUnavailable)
  useEffect(() => {
    reportUnavailable.current = onUnavailable
  })

  useEffect(() => {
    let stream: MediaStream | null = null
    // Changes on every start and stop, so a camera that opens late is turned off.
    let attempt = 0

    const stop = () => {
      attempt++
      stream?.getTracks().forEach((track) => track.stop())
      stream = null
      setReady(false)
    }

    const start = async () => {
      const current = ++attempt
      try {
        // Undefined on pages without HTTPS and in some in-app browsers.
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera is not supported')
        const opened = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: selfie ? 'user' : 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } },
        })
        if (current !== attempt) {
          opened.getTracks().forEach((track) => track.stop())
          return
        }
        stream = opened
        if (videoRef.current) videoRef.current.srcObject = opened
      } catch (error) {
        if (current === attempt) {
          reportUnavailable.current(error instanceof DOMException && error.name === 'NotAllowedError')
        }
      }
    }

    const onVisibilityChange = () => {
      if (document.hidden) stop()
      else if (!stream) void start()
    }

    void start()
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      stop()
    }
  }, [selfie])

  const box = fitFrame(viewport, FRAMES[frame].ratio, 20)

  const shoot = async () => {
    const video = videoRef.current
    if (!video || !ready || taking) return
    setTaking(true)
    try {
      const size = { width: video.videoWidth, height: video.videoHeight }
      // Both files must come from the same instant, so the image is frozen first.
      const still = await createImageBitmap(video)
      const area = frameToSource(box, viewport, size, FRAMES[frame].margin)
      const [cropped, full] = await Promise.all([
        cropToFile(still, size, area, 'foto'),
        cropToFile(still, size, { x: 0, y: 0, ...size }, 'foto'),
      ])
      still.close()
      onShot({ cropped, full, isSmall: area.width < FRAMES[frame].minWidth })
    } catch (error) {
      console.error('Error taking the photo:', error)
      reportUnavailable.current(false)
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div ref={viewportRef} className="relative min-h-0 flex-1 overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          onPlaying={() => setReady(true)}
          className={cn('absolute inset-0 size-full object-cover', selfie && '-scale-x-100')}
        />
        {!ready && (
          <p role="status" className="absolute inset-0 grid place-items-center">
            <span className="flex flex-col items-center gap-3 text-sm">
              <LoaderCircle className="size-7 animate-spin" aria-hidden="true" />
              Abriendo la cámara…
            </span>
          </p>
        )}
        <div
          data-frame
          aria-hidden="true"
          className={cn(
            'absolute border-[3px] border-white shadow-[0_0_0_9999px_rgb(0_0_0/0.6)] transition-[width,height,left,top] duration-200',
            selfie ? 'rounded-[50%]' : 'rounded-2xl',
            !ready && 'invisible'
          )}
          style={{
            // The oval is narrower than the square that is saved, so the face gets some air around it.
            left: selfie ? box.x + box.width * 0.13 : box.x,
            width: selfie ? box.width * 0.74 : box.width,
            top: box.y,
            height: box.height,
          }}
        />
      </div>

      <div className="space-y-4 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
        <p className="text-center text-sm font-medium">{HINTS[frame]}</p>
        <FrameToggle frames={frames} value={frame} onChange={onFrameChange} />
        <div className="mx-auto grid max-w-md grid-cols-3 items-center">
          <button
            type="button"
            onClick={onPickFile}
            className="flex min-h-12 flex-col items-center justify-center gap-1 justify-self-start rounded-2xl px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Images className="size-6" aria-hidden="true" />
            Elegir archivo
          </button>
          <button
            type="button"
            aria-label="Sacar foto"
            disabled={!ready || taking}
            onClick={() => void shoot()}
            className="size-[4.5rem] justify-self-center rounded-full border-4 border-black bg-white ring-4 ring-white transition-transform focus-visible:outline-none focus-visible:ring-primary active:scale-90 disabled:opacity-40"
          />
        </div>
      </div>
    </div>
  )
}
