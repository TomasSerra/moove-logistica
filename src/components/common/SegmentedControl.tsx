import { useLayoutEffect, useRef, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface Segment<T extends string> {
  value: T
  label: string
  icon?: LucideIcon
  count?: number
}

export interface SegmentedControlProps<T extends string> {
  segments: Segment<T>[]
  value: T
  onChange: (value: T) => void
  label: string
  /** Shows only icons; labels stay available to screen readers. */
  iconOnly?: boolean
  className?: string
}

export function SegmentedControl<T extends string>({
  segments,
  value,
  onChange,
  label,
  iconOnly = false,
  className,
}: SegmentedControlProps<T>) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [thumb, setThumb] = useState<{ left: number; width: number } | null>(null)

  useLayoutEffect(() => {
    const track = trackRef.current
    if (!track) return

    const measure = () => {
      const active = track.querySelector<HTMLElement>('[aria-pressed="true"]')
      if (active) setThumb({ left: active.offsetLeft, width: active.offsetWidth })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(track)
    return () => observer.disconnect()
  }, [value, segments])

  return (
    <div className={cn('no-scrollbar max-w-full overflow-x-auto rounded-full bg-secondary', className)}>
      <div ref={trackRef} role="group" aria-label={label} className="relative flex w-max min-w-full p-1">
        {thumb && (
          <span
            aria-hidden="true"
            className="absolute inset-y-1 left-0 rounded-full bg-card shadow-soft transition-[transform,width] duration-300 ease-out"
            style={{ width: thumb.width, transform: `translateX(${thumb.left}px)` }}
          />
        )}
        {segments.map(({ value: segment, label: text, icon: Icon, count }) => {
          const active = segment === value
          return (
            <button
              key={segment}
              type="button"
              aria-pressed={active}
              title={iconOnly ? text : undefined}
              onClick={(event) => {
                onChange(segment)
                event.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
              }}
              className={cn(
                'relative flex h-9 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring coarse:h-11',
                active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {Icon && <Icon className="size-4 shrink-0" aria-hidden="true" />}
              <span className={cn(iconOnly && 'sr-only')}>{text}</span>
              {count !== undefined && (
                <span className="text-xs font-medium tabular-nums text-muted-foreground">{count}</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
