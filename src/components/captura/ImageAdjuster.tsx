import { useState } from 'react'
import { Check, LoaderCircle, RotateCw } from 'lucide-react'
import Cropper, { type Area } from 'react-easy-crop'
import 'react-easy-crop/react-easy-crop.css'
import { Button } from '@/components/ui/button'
import { FRAMES, cropToFile, type FrameId } from '@/lib/image-frame'
import { FrameToggle } from './FrameToggle'
import { onBlack } from './styles'

interface ImageAdjusterProps {
  url: string
  frames: FrameId[]
  frame: FrameId
  onFrameChange: (frame: FrameId) => void
  onDone: (file: File) => void
  onError: () => void
}

const MIN_ZOOM = 0.5
const MAX_ZOOM = 5

export function ImageAdjuster({ url, frames, frame, onFrameChange, onDone, onError }: ImageAdjusterProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [turns, setTurns] = useState(0)
  const [tilt, setTilt] = useState(0)
  const [area, setArea] = useState<Area | null>(null)
  const [saving, setSaving] = useState(false)

  const rotation = turns * 90 + tilt
  const isSmall = !!area && area.width < FRAMES[frame].minWidth

  const save = async () => {
    if (!area || saving) return
    setSaving(true)
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      onDone(await cropToFile(image, { width: image.naturalWidth, height: image.naturalHeight }, area, 'foto', rotation))
    } catch (error) {
      console.error('Error cropping the photo:', error)
      onError()
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="relative min-h-0 flex-1">
        <Cropper
          image={url}
          crop={crop}
          zoom={zoom}
          rotation={rotation}
          aspect={FRAMES[frame].ratio}
          minZoom={MIN_ZOOM}
          maxZoom={MAX_ZOOM}
          // Zoomed out, the photo is smaller than the frame and has to be able to move inside it.
          restrictPosition={zoom >= 1}
          disableAutomaticStylesInjection
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={(_, pixels) => setArea(pixels)}
          mediaProps={{ onError, alt: 'Foto para ajustar' }}
          style={{ cropAreaStyle: { border: '3px solid white', color: 'rgb(0 0 0 / 0.6)' } }}
        />
      </div>

      <div className="px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
        <div className="mx-auto w-full max-w-md space-y-4">
          <p className="text-center text-sm font-medium" role="status">
            {isSmall ? 'Puede verse borroso: usa una foto sacada más de cerca.' : 'Mueve la foto y acércala hasta llenar el recuadro'}
          </p>
          <FrameToggle frames={frames} value={frame} onChange={onFrameChange} />
          <div className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 text-sm">
            <label htmlFor="adjust-zoom">Zoom</label>
            <input
              id="adjust-zoom"
              type="range"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={0.01}
              value={zoom}
              onChange={(event) => setZoom(event.target.valueAsNumber)}
              className="h-9 w-full accent-primary"
            />
            <label htmlFor="adjust-tilt">Enderezar</label>
            <input
              id="adjust-tilt"
              type="range"
              min={-45}
              max={45}
              step={0.5}
              value={tilt}
              onChange={(event) => setTilt(event.target.valueAsNumber)}
              className="h-9 w-full accent-primary"
            />
          </div>
          <div className="flex gap-2">
            <Button type="button" size="lg" className={onBlack} variant="ghost" onClick={() => setTurns((turns + 1) % 4)}>
              <RotateCw />
              Girar
            </Button>
            <Button type="button" size="lg" className="flex-1" disabled={!area || saving} onClick={() => void save()}>
              {saving ? <LoaderCircle className="animate-spin" /> : <Check />}
              Usar foto
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
