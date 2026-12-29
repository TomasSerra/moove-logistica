import truckSvg from '@/assets/truck.svg?raw'
import { cn } from '@/lib/utils'

interface TruckProps {
  driving?: boolean
  road?: boolean
  className?: string
}

export function Truck({ driving = false, road = false, className }: TruckProps) {
  return (
    <div className={cn('truck-scene', driving && 'is-driving', className)} aria-hidden="true">
      <div dangerouslySetInnerHTML={{ __html: truckSvg }} />
      {road && <div className="truck-road" />}
    </div>
  )
}
