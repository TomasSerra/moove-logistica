import { useState } from 'react'
import { Flag } from 'lucide-react'
import { Truck } from '@/components/brand/Truck'

export function TruckProgress({ completed, total }: { completed: number; total: number }) {
  const [moving, setMoving] = useState(false)
  const percent = total > 0 ? (completed / total) * 100 : 0

  return (
    <div>
      {/* The wrapper that slides the truck is as wide as the track: clip it so it never widens the page. */}
      <div className="relative overflow-x-clip pt-9">
        <Flag className="absolute right-0 top-3 size-5 text-muted-foreground" aria-hidden="true" />
        {/* Track minus truck, so a 100% shift parks the truck exactly at the end. */}
        <div
          className="pointer-events-none absolute bottom-0 left-0 w-[calc(100%-4rem)] transition-transform duration-1000 ease-out"
          style={{ transform: `translateX(${percent}%)` }}
          onTransitionStart={() => setMoving(true)}
          onTransitionEnd={() => setMoving(false)}
        >
          <Truck driving={moving} className="!w-16" />
        </div>
        <progress className="road-progress" value={completed} max={total} aria-label="Documentos completos" />
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        <span className="font-semibold tabular-nums text-foreground">
          {completed} de {total}
        </span>{' '}
        documentos completos
      </p>
    </div>
  )
}
