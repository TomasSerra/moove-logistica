import { Truck } from './Truck'
import { cn } from '@/lib/utils'

interface TruckLoaderProps {
  label?: string
  size?: 'sm' | 'md'
  className?: string
}

/** Fades in after 300 ms, so quick loads never flash a loader. */
export function TruckLoader({ label = 'Cargando', size = 'md', className }: TruckLoaderProps) {
  return (
    <div
      role="status"
      className={cn(
        'flex flex-col items-center gap-3 text-brand duration-300 animate-in fade-in fill-mode-backwards [animation-delay:300ms]',
        className
      )}
    >
      <Truck driving road className={size === 'sm' ? '!w-20' : '!w-36'} />
      <span className="text-sm font-medium text-muted-foreground">{label}…</span>
    </div>
  )
}
