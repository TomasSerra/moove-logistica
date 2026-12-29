import { useState } from 'react'
import { ArrowRight, FolderOpen, PauseCircle } from 'lucide-react'
import { StateMessage } from '@/components/common/StateMessage'
import { Completion } from '@/components/formulario/Completion'
import { DocumentWizard } from '@/components/formulario/DocumentWizard'
import { FormGate } from '@/components/formulario/FormGate'
import { RenewalIntro, RenewalWizard } from '@/components/formulario/Renewal'
import { Button } from '@/components/ui/button'
import { DOCUMENTS, type DocumentDefinition } from '@/config/documents'
import { getDocumentsToRenew } from '@/lib/documents'
import type { Transportista } from '@/types/transportista'

export function DocumentFormPage() {
  return (
    <FormGate purpose="Confirma tu DNI para cargar tu documentación.">
      {(transportista, criticalDays) => <CarrierForm transportista={transportista} criticalDays={criticalDays} />}
    </FormGate>
  )
}

function CarrierForm({ transportista, criticalDays }: { transportista: Transportista; criticalDays?: number }) {
  const [renewal, setRenewal] = useState<{ transportista: Transportista; documents: DocumentDefinition[] } | null>(null)
  if (renewal) return <RenewalWizard {...renewal} />

  return (
    <DocumentWizard
      transportista={transportista}
      documents={DOCUMENTS}
      mode="complete"
      renderDone={({ review, transportista: updated }) => {
        const reviewButton = (className?: string) => (
          <Button variant="secondary" className={className} onClick={review}>
            <FolderOpen />
            Revisar documentación
          </Button>
        )
        // Everything is loaded, but what expired still has to be replaced.
        const documents = getDocumentsToRenew(updated, criticalDays)
        return documents.length > 0 ? (
          <RenewalIntro
            transportista={updated}
            documents={documents}
            criticalDays={criticalDays}
            onStart={() => setRenewal({ transportista: updated, documents })}
          >
            {reviewButton('mt-3 w-full')}
          </RenewalIntro>
        ) : (
          <Completion
            title="¡Listo, completaste todo!"
            description={`Gracias, ${transportista.firstName.trim()}. Recibimos todos tus documentos y no tienes que hacer nada más.`}
          >
            {reviewButton()}
          </Completion>
        )
      }}
      renderPaused={({ pending, review, transportista: updated }) => {
        const documents = getDocumentsToRenew(updated, criticalDays)
        return (
          <StateMessage
            as="h1"
            icon={PauseCircle}
            hue={44}
            title={pending === 1 ? 'Te falta un documento' : `Te faltan ${pending} documentos`}
            description="Lo que subiste ya está guardado. Cuando tengas el resto, entra de nuevo con este mismo link."
          >
            <Button onClick={review}>
              Seguir completando
              <ArrowRight />
            </Button>
            {documents.length > 0 && (
              <Button variant="secondary" onClick={() => setRenewal({ transportista: updated, documents })}>
                {documents.length === 1 ? 'Renovar un documento vencido o por vencer' : `Renovar ${documents.length} vencidos o por vencer`}
              </Button>
            )}
          </StateMessage>
        )
      }}
    />
  )
}
