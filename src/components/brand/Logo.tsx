import { cn } from '@/lib/utils'
import { LOGO_PATHS, LOGO_VIEW_BOX } from './logo-paths'

/** Its colors come from the `--logo-*` variables, which change with the theme. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox={LOGO_VIEW_BOX} role="img" aria-label="Moove Logística" className={cn('h-10 w-auto shrink-0', className)}>
      {LOGO_PATHS.map(({ tone, d }) => (
        <path key={d} d={d} fill={`var(--logo-${tone})`} />
      ))}
    </svg>
  )
}
