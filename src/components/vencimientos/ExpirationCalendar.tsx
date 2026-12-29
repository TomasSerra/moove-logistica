import { useMemo, useState } from 'react'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { es } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Coffee } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ExpirationBadge } from '@/components/common/ExpirationBadge'
import { IconTile } from '@/components/common/IconTile'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { DOCUMENT_ICONS } from '@/config/documents'
import { EXPIRATION_STATUS } from '@/config/status'
import type { ExpirationStatus } from '@/lib/date-utils'
import { expirationLink } from '@/lib/links'
import { cn } from '@/lib/utils'
import type { Expiration } from '@/types/transportista'

const WEEK_DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
const WEEK = { weekStartsOn: 1 } as const

const dayKey = (date: Date) => format(date, 'yyyy-MM-dd')

export function ExpirationCalendar({ expirations }: { expirations: Expiration[] }) {
  const today = startOfDay(new Date())
  const [month, setMonth] = useState(() => startOfMonth(today))
  const [selected, setSelected] = useState(today)

  const byDay = useMemo(() => {
    const map = new Map<string, Expiration[]>()
    expirations.forEach((item) => {
      const key = dayKey(item.expirationDate)
      map.set(key, [...(map.get(key) ?? []), item])
    })
    return map
  }, [expirations])

  const days = eachDayOfInterval({ start: startOfWeek(month, WEEK), end: endOfWeek(endOfMonth(month), WEEK) })

  /** Lands on something useful: today, or the first day of the month with an expiration. */
  const showMonth = (next: Date) => {
    setMonth(next)
    const first = eachDayOfInterval({ start: next, end: endOfMonth(next) }).find((day) => byDay.has(dayKey(day)))
    setSelected(isSameMonth(next, today) ? today : (first ?? next))
  }

  const selectedItems = byDay.get(dayKey(selected)) ?? []

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <Card className="p-3 sm:p-5">
        <div className="flex items-center justify-between gap-2 pb-3 pl-2">
          <h2 className="text-xl font-semibold tracking-tight first-letter:uppercase" aria-live="polite">
            {format(month, 'MMMM yyyy', { locale: es })}
          </h2>
          <div className="flex items-center">
            <Button variant="ghost" size="icon" aria-label="Mes anterior" onClick={() => showMonth(addMonths(month, -1))}>
              <ChevronLeft />
            </Button>
            <Button variant="ghost" className="px-3" onClick={() => showMonth(startOfMonth(today))}>
              Hoy
            </Button>
            <Button variant="ghost" size="icon" aria-label="Mes siguiente" onClick={() => showMonth(addMonths(month, 1))}>
              <ChevronRight />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-7" aria-hidden="true">
          {WEEK_DAYS.map((day) => (
            <div key={day} className="pb-2 text-center text-xs font-medium text-muted-foreground">
              <span className="sm:hidden">{day[0]}</span>
              <span className="max-sm:hidden">{day.slice(0, 3)}</span>
            </div>
          ))}
        </div>

        <div key={month.toISOString()} className="grid animate-rise grid-cols-7 gap-0.5 sm:gap-1">
          {days.map((day) => (
            <DayCell
              key={day.toISOString()}
              day={day}
              items={byDay.get(dayKey(day)) ?? []}
              outside={!isSameMonth(day, month)}
              isToday={isSameDay(day, today)}
              isSelected={isSameDay(day, selected)}
              onSelect={() => {
                setSelected(day)
                if (!isSameMonth(day, month)) setMonth(startOfMonth(day))
              }}
            />
          ))}
        </div>

        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-border/60 px-2 pt-4 text-sm text-muted-foreground">
          {Object.values(EXPIRATION_STATUS).map(({ label, dot }) => (
            <li key={label} className="flex items-center gap-2">
              <span className={cn('size-2.5 rounded-full', dot)} aria-hidden="true" />
              {label}
            </li>
          ))}
        </ul>
      </Card>

      <Card className="overflow-hidden" aria-live="polite">
        <h2 className="px-5 pb-3 pt-5 text-lg font-semibold tracking-tight first-letter:uppercase">
          {isSameDay(selected, today) ? 'Hoy' : format(selected, "EEEE d 'de' MMMM", { locale: es })}
        </h2>
        {selectedItems.length === 0 ? (
          <p className="flex items-center gap-3 px-5 pb-6 text-muted-foreground">
            <Coffee className="size-5 shrink-0" aria-hidden="true" />
            Este día no vence nada.
          </p>
        ) : (
          <ul key={dayKey(selected)} className="animate-rise divide-y divide-border/60 border-t border-border/60">
            {selectedItems.map((item) => (
              <li key={`${item.transportistaId}-${item.documentKey}`}>
                <Link
                  to={expirationLink(item)}
                  viewTransition
                  className="flex items-start gap-3 px-5 py-4 transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <IconTile icon={DOCUMENT_ICONS[item.documentKey]} size="sm" variant="flat" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold leading-snug">{item.documentType}</span>
                    <span className="block text-sm text-muted-foreground">{item.transportistaName}</span>
                    <ExpirationBadge status={item.status} className="mt-2" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

interface DayCellProps {
  day: Date
  items: Expiration[]
  outside: boolean
  isToday: boolean
  isSelected: boolean
  onSelect: () => void
}

function DayCell({ day, items, outside, isToday, isSelected, onSelect }: DayCellProps) {
  const statuses = [...new Set(items.map(({ status }) => status))] as ExpirationStatus[]
  const count = items.length === 0 ? '' : `, ${items.length} ${items.length === 1 ? 'vencimiento' : 'vencimientos'}`

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      aria-current={isToday ? 'date' : undefined}
      aria-label={`${format(day, "d 'de' MMMM", { locale: es })}${count}`}
      onClick={onSelect}
      className={cn(
        'flex min-h-14 flex-col items-center gap-1 rounded-2xl p-1 pt-1.5 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:min-h-24 lg:items-stretch lg:p-1.5',
        isSelected && 'bg-secondary hover:bg-secondary',
        outside && 'text-muted-foreground'
      )}
    >
      <span
        className={cn(
          'grid size-7 place-items-center rounded-full text-sm tabular-nums',
          isToday ? 'bg-primary font-bold text-primary-foreground' : outside ? 'font-normal' : 'font-semibold'
        )}
      >
        {format(day, 'd')}
      </span>

      <span className="flex gap-1 lg:hidden">
        {statuses.map((status) => (
          <span key={status} className={cn('size-1.5 rounded-full', EXPIRATION_STATUS[status].dot)} />
        ))}
      </span>

      <span className="hidden min-w-0 space-y-1 lg:block">
        {items.slice(0, 2).map((item) => (
          <span
            key={`${item.transportistaId}-${item.documentKey}`}
            className="flex items-center gap-1.5 text-xs leading-tight text-muted-foreground"
          >
            <span className={cn('size-1.5 shrink-0 rounded-full', EXPIRATION_STATUS[item.status].dot)} />
            <span className="truncate">{item.transportistaName}</span>
          </span>
        ))}
        {items.length > 2 && <span className="block pl-3 text-xs font-medium">y {items.length - 2} más</span>}
      </span>
    </button>
  )
}
