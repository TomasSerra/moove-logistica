import type { CSSProperties } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface IconTileProps {
  icon: LucideIcon
  /** Hue of the soft 3D surface. Defaults to the brand lime. */
  hue?: number
  /** `flat` is the quiet version for lists. */
  variant?: '3d' | 'flat'
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const SIZES = {
  sm: 'size-10 rounded-xl [&_svg]:size-5',
  md: 'size-12 rounded-2xl [&_svg]:size-6',
  lg: 'size-20 rounded-[1.6rem] [&_svg]:size-10',
}

export function IconTile({ icon: Icon, hue, variant = '3d', size = 'md', className }: IconTileProps) {
  return (
    <span
      aria-hidden="true"
      style={hue === undefined ? undefined : ({ '--h': hue } as CSSProperties)}
      className={cn(
        SIZES[size],
        variant === '3d' ? 'tile-3d' : 'grid shrink-0 place-items-center bg-secondary text-foreground/75',
        className
      )}
    >
      <Icon strokeWidth={size === 'lg' ? 1.9 : 2.1} />
    </span>
  )
}
