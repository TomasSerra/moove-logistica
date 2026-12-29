export type FrameId = 'card' | 'page' | 'face' | 'vehicle'

interface Frame {
  label: string
  /** Width divided by height. */
  ratio: number
  /** Kept around the frame so a slightly misplaced document does not lose an edge. */
  margin: number
  /** Below this width, in pixels, the text is probably not readable. */
  minWidth: number
}

export const FRAMES: Record<FrameId, Frame> = {
  card: { label: 'Tarjeta', ratio: 85.6 / 54, margin: 0.04, minWidth: 600 },
  page: { label: 'Hoja', ratio: 1 / Math.SQRT2, margin: 0.04, minWidth: 700 },
  face: { label: 'Rostro', ratio: 1, margin: 0, minWidth: 300 },
  vehicle: { label: 'Vehículo', ratio: 4 / 3, margin: 0, minWidth: 600 },
}

export interface Size {
  width: number
  height: number
}

export interface Rect extends Size {
  x: number
  y: number
}

/** Largest centered rectangle of that proportion, leaving `padding` on every side. */
export function fitFrame(viewport: Size, ratio: number, padding: number): Rect {
  const available = {
    width: Math.max(0, viewport.width - padding * 2),
    height: Math.max(0, viewport.height - padding * 2),
  }
  const width = Math.min(available.width, available.height * ratio)
  const height = width / ratio
  return { x: (viewport.width - width) / 2, y: (viewport.height - height) / 2, width, height }
}

/**
 * Translates the frame drawn over a video (shown with `object-fit: cover`) to the pixels of
 * the video itself. The margin shrinks evenly near the borders, so the proportion never changes.
 */
export function frameToSource(frame: Rect, viewport: Size, source: Size, margin = 0): Rect {
  const scale = Math.max(viewport.width / source.width, viewport.height / source.height)
  const width = frame.width / scale
  const height = frame.height / scale
  const x = (frame.x - viewport.width / 2) / scale + source.width / 2
  const y = (frame.y - viewport.height / 2) / scale + source.height / 2

  const room = Math.min(
    x / width,
    y / height,
    (source.width - x - width) / width,
    (source.height - y - height) / height
  )
  const extra = Math.max(0, Math.min(margin, room))
  return {
    x: x - width * extra,
    y: y - height * extra,
    width: width * (1 + extra * 2),
    height: height * (1 + extra * 2),
  }
}

/** Box that holds an image once rotated. */
export function rotatedSize({ width, height }: Size, degrees: number): Size {
  const angle = (degrees * Math.PI) / 180
  const cos = Math.abs(Math.cos(angle))
  const sin = Math.abs(Math.sin(angle))
  return { width: width * cos + height * sin, height: width * sin + height * cos }
}

const MAX_SIDE = 2400

/** Draws `area` (in pixels of the rotated source) into a new JPEG. */
export async function cropToFile(
  source: CanvasImageSource,
  size: Size,
  area: Rect,
  name: string,
  degrees = 0
): Promise<File> {
  const scale = Math.min(1, MAX_SIDE / Math.max(area.width, area.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(area.width * scale)
  canvas.height = Math.round(area.height * scale)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas is not available')

  // What falls outside the photo stays white, like paper.
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.imageSmoothingQuality = 'high'

  const box = rotatedSize(size, degrees)
  context.scale(scale, scale)
  context.translate(box.width / 2 - area.x, box.height / 2 - area.y)
  context.rotate((degrees * Math.PI) / 180)
  context.drawImage(source, -size.width / 2, -size.height / 2, size.width, size.height)

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92))
  if (!blob) throw new Error('The photo could not be created')
  return new File([blob], `${name}.jpg`, { type: 'image/jpeg' })
}
