import { FRAMES, type FrameId } from '@/lib/image-frame'
import { cn } from '@/lib/utils'

interface FrameToggleProps {
  frames: FrameId[]
  value: FrameId
  onChange: (frame: FrameId) => void
}

/** Only for documents that come in more than one shape. */
export function FrameToggle({ frames, value, onChange }: FrameToggleProps) {
  if (frames.length < 2) return null
  return (
    <div role="group" aria-label="Forma del documento" className="mx-auto flex w-fit rounded-full bg-white/15 p-1">
      {frames.map((frame) => (
        <button
          key={frame}
          type="button"
          aria-pressed={frame === value}
          onClick={() => onChange(frame)}
          className={cn(
            'h-9 rounded-full px-5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white coarse:h-11',
            frame === value ? 'bg-white text-black' : 'text-white'
          )}
        >
          {FRAMES[frame].label}
        </button>
      ))}
    </div>
  )
}
