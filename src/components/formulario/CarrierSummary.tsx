import { ChevronRight, MapPin, Truck } from 'lucide-react'
import { CarrierStatusBadge } from '@/components/common/CarrierStatusBadge'
import { ExpirationBadge } from '@/components/common/ExpirationBadge'
import { IconTile } from '@/components/common/IconTile'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { SECTIONS, type DocumentDefinition } from '@/config/documents'
import { isAddressComplete, isVehicleComplete } from '@/lib/carrier-form'
import { formatDate } from '@/lib/date-utils'
import { getDocumentStatus, getExpiration, isDocumentComplete, readPath } from '@/lib/documents'
import type { Transportista } from '@/types/transportista'
import type { CarrierSection } from './CarrierSectionEditor'
import { FormShell } from './FormShell'

interface Props {
  carrier: Transportista
  documents: DocumentDefinition[]
  criticalDays?: number
  warningDays?: number
  onOpen: (section: CarrierSection) => void
  onComplete?: () => void
}

export function CarrierSummary({ carrier, documents, criticalDays, warningDays, onOpen, onComplete }: Props) {
  const read = (path: string) => readPath(carrier, path)
  const notices = documents.flatMap((document) => {
    const status = getDocumentStatus(document, read, warningDays, criticalDays)
    const date = getExpiration(document, read)
    return status && status !== 'valid' && date ? [{ document, status, date }] : []
  }).sort((a, b) => a.date.toMillis() - b.date.toMillis())

  return (
    <FormShell>
      <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6 sm:px-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight">Tus datos y documentos</h1>
          <p className="mb-3 mt-1 text-muted-foreground">{carrier.firstName} {carrier.lastName}</p>
          <CarrierStatusBadge transportista={carrier} />
        </header>
        {onComplete && <Button onClick={onComplete}>Completar documentación</Button>}
        {notices.length > 0 && (
          <section aria-labelledby="carrier-expirations">
            <h2 id="carrier-expirations" className="mb-2 font-semibold">Vencimientos</h2>
            <Card className="divide-y divide-border overflow-hidden">
              {notices.map(({ document, status, date }) => (
                <button key={document.key} type="button" className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-accent/60" onClick={() => onOpen(document)}>
                  <span className="min-w-0">
                    <span className="block font-medium">{document.label}</span>
                    <span className="block text-sm text-muted-foreground">{formatDate(date)}</span>
                  </span>
                  <ExpirationBadge status={status} />
                </button>
              ))}
            </Card>
          </section>
        )}
        {SECTIONS.map(({ key, label }) => {
          const rows = documents.filter((document) => document.section === key).map((document) => {
            const date = getExpiration(document, read)
            const detail = !isDocumentComplete(document, read) ? 'Pendiente de completar' : date ? `Vence el ${formatDate(date)}` : undefined
            return { label: document.label, icon: document.icon, section: document as CarrierSection, detail }
          })
          if (key === 'driver') rows.unshift({ label: 'Domicilio', icon: MapPin, section: 'address', detail: isAddressComplete(carrier.address) ? carrier.address?.locality : 'Pendiente de completar' })
          if (key === 'vehicle') rows.unshift({ label: 'Datos y fotos del vehículo', icon: Truck, section: 'vehicle', detail: isVehicleComplete(carrier) ? carrier.vehicle?.plate : 'Pendiente de completar' })
          if (rows.length === 0) return null
          return (
            <section key={key} aria-labelledby={`carrier-section-${key}`}>
              <h2 id={`carrier-section-${key}`} className="mb-2 font-semibold">{label}</h2>
              <Card className="divide-y divide-border overflow-hidden">
                {rows.map(({ label: name, icon, section, detail }) => (
                  <button key={name} type="button" className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring" onClick={() => onOpen(section)}>
                    <IconTile icon={icon} size="sm" variant="flat" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{name}</span>
                      {detail && <span className="block text-sm text-muted-foreground">{detail}</span>}
                    </span>
                    <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                  </button>
                ))}
              </Card>
            </section>
          )
        })}
      </div>
    </FormShell>
  )
}
