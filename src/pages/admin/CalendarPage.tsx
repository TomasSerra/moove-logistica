import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
} from 'date-fns'
import { es } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, ArrowLeft } from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useExpirations } from '@/hooks/useVencimientos'
import { ROUTES } from '@/config/constants'
import { Loader2 } from 'lucide-react'

export function CalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const { expirations, isLoading } = useExpirations()

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 1 })
    const end = endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 1 })

    const days = []
    let day = start

    while (day <= end) {
      days.push(day)
      day = addDays(day, 1)
    }

    return days
  }, [currentMonth])

  const expirationsByDate = useMemo(() => {
    const map = new Map<string, typeof expirations>()

    expirations.forEach((e) => {
      const dateKey = format(e.expirationDate, 'yyyy-MM-dd')
      const existing = map.get(dateKey) || []
      map.set(dateKey, [...existing, e])
    })

    return map
  }, [expirations])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  const weekDays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'expired':
        return 'bg-red-500'
      case 'critical':
        return 'bg-orange-500'
      case 'warning':
        return 'bg-yellow-500'
      case 'valid':
        return 'bg-green-500'
      default:
        return 'bg-gray-500'
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to={ROUTES.ADMIN_EXPIRATIONS}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Calendario</h1>
          <p className="text-muted-foreground">
            Vista mensual de vencimientos
          </p>
        </div>
      </div>

      {/* Calendar */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="capitalize">
            {format(currentMonth, 'MMMM yyyy', { locale: es })}
          </CardTitle>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              onClick={() => setCurrentMonth(new Date())}
            >
              Hoy
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Week days header */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {weekDays.map((day) => (
              <div
                key={day}
                className="text-center text-sm font-medium text-muted-foreground py-2"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((day, index) => {
              const dateKey = format(day, 'yyyy-MM-dd')
              const dayExpirations = expirationsByDate.get(dateKey) || []
              const isCurrentMonth = isSameMonth(day, currentMonth)
              const isToday = isSameDay(day, new Date())

              return (
                <div
                  key={index}
                  className={`
                    min-h-[100px] p-2 border rounded-lg
                    ${isCurrentMonth ? 'bg-moove-surface' : 'bg-moove-background opacity-50'}
                    ${isToday ? 'border-primary' : 'border-moove-border'}
                  `}
                >
                  <div
                    className={`
                      text-sm font-medium mb-1
                      ${isToday ? 'text-primary' : ''}
                    `}
                  >
                    {format(day, 'd')}
                  </div>
                  <div className="space-y-1">
                    {dayExpirations.slice(0, 3).map((e, idx) => (
                      <Link
                        key={idx}
                        to={`${ROUTES.ADMIN_TRANSPORTISTAS}/${e.transportistaId}`}
                        className="block"
                      >
                        <div
                          className={`
                            text-xs p-1 rounded truncate
                            ${getStatusColor(e.status)} bg-opacity-20
                            hover:bg-opacity-30 transition-colors
                          `}
                          title={`${e.transportistaName} - ${e.documentType}`}
                        >
                          <span className={`inline-block w-2 h-2 rounded-full mr-1 ${getStatusColor(e.status)}`} />
                          {e.transportistaName.split(' ')[0]}
                        </div>
                      </Link>
                    ))}
                    {dayExpirations.length > 3 && (
                      <div className="text-xs text-muted-foreground text-center">
                        +{dayExpirations.length - 3} más
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Legend */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <span className="text-sm">Vencido</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-orange-500" />
              <span className="text-sm">Crítico</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <span className="text-sm">Por vencer</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <span className="text-sm">Vigente</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
