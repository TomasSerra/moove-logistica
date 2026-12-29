import type { ReactNode } from 'react'
import { ArrowRight, PauseCircle } from 'lucide-react'
import { ExpirationBadge } from '@/components/common/ExpirationBadge'
import { IconTile } from '@/components/common/IconTile'
import { StateMessage } from '@/components/common/StateMessage'
import { Button } from '@/components/ui/button'
import { DOCUMENTS, type DocumentDefinition } from '@/config/documents'
import { formatDate } from '@/lib/date-utils'
import { countCompleteDocuments, getDocumentStatus, getExpiration, readPath } from '@/lib/documents'
import type { Transportista } from '@/types/transportista'
import { Completion } from './Completion'
import { DocumentWizard } from './DocumentWizard'

interface RenewalIntroProps {
  transportista: Transportista
  documents: DocumentDefinition[]
  criticalDays?: number
  onStart: () => void
  children?: ReactNode
}

/** What expired or is about to, before asking for the new documents. */
export function RenewalIntro({ transportista, documents, criticalDays, onStart, children }: RenewalIntroProps) {
  const read = (path: string) => readPath(transportista, path)
  return (
    <div className="animate-rise">
      <h1 className="text-3xl font-bold tracking-tight">
        {documents.length === 1 ? 'Un documento para renovar' : `${documents.length} documentos para renovar`}
      </h1>
      <p className="mt-2 text-muted-foreground">Ten a mano los documentos nuevos y su fecha de vencimiento.</p>
      <ul className="mt-6 divide-y divide-border/70 rounded-3xl border border-border/70 bg-card px-4 shadow-soft">
        {documents.map((definition) => {
          const status = getDocumentStatus(definition, read, undefined, criticalDays)
          return (
            <li key={definition.key} className="flex items-center gap-3 py-3.5">
              <IconTile icon={definition.icon} size="sm" variant="flat" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-snug">{definition.label}</p>
                <p className="text-sm text-muted-foreground">
                  {status === 'expired' ? 'Venció el' : 'Vence el'} {formatDate(getExpiration(definition, read))}
                </p>
              </div>
              {status && <ExpirationBadge status={status} />}
            </li>
          )
        })}
      </ul>
      <Button size="lg" className="mt-6 w-full" onClick={onStart}>
        Empezar
        <ArrowRight />
      </Button>
      {children}
    </div>
  )
}

/** `documents` must stay the same while renewing: each saved date would otherwise drop one and skip the next. */
export function RenewalWizard({ transportista, documents }: { transportista: Transportista; documents: DocumentDefinition[] }) {
  const thanks = `Gracias, ${transportista.firstName.trim()}. Recibimos los documentos nuevos`
  return (
    <DocumentWizard
      transportista={transportista}
      documents={documents}
      mode="renew"
      renderDone={({ transportista: updated }) => {
        const missing = DOCUMENTS.length - countCompleteDocuments(updated)
        return missing === 0 ? (
          <Completion title="¡Listo, estás al día!" description={`${thanks} y no tienes que hacer nada más.`} />
        ) : (
          <Completion
            title="¡Listo, renovaste todo!"
            description={`${thanks}. Todavía ${missing === 1 ? 'te falta completar un documento' : `te faltan completar ${missing} documentos`} en tu link personal.`}
          />
        )
      }}
      renderPaused={({ pending, review }) => (
        <StateMessage
          as="h1"
          icon={PauseCircle}
          hue={44}
          title={pending === 1 ? 'Te falta renovar un documento' : `Te falta renovar ${pending} documentos`}
          description="Los que ya renovaste están guardados. Para el resto, entra de nuevo con este mismo link."
        >
          <Button onClick={review}>
            Seguir renovando
            <ArrowRight />
          </Button>
        </StateMessage>
      )}
    />
  )
}
