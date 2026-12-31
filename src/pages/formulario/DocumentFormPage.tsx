import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowRight, PauseCircle } from 'lucide-react'
import { StateMessage } from '@/components/common/StateMessage'
import { CarrierSectionEditor, type CarrierSection } from '@/components/formulario/CarrierSectionEditor'
import { CarrierSummary } from '@/components/formulario/CarrierSummary'
import { DocumentWizard } from '@/components/formulario/DocumentWizard'
import { FormGate } from '@/components/formulario/FormGate'
import type { DocumentDefinition } from '@/config/documents'
import { Button } from '@/components/ui/button'
import { getRequestedFormDocuments } from '@/lib/carrier-form'
import { getDocumentStatus, isDocumentComplete, readPath } from '@/lib/documents'
import type { Transportista } from '@/types/transportista'

export function DocumentFormPage() {
  const [params] = useSearchParams()
  const permits = params.get('permisos')
  const documents = getRequestedFormDocuments(permits)
  return (
    <FormGate purpose="Confirma tu DNI para completar o actualizar tus datos.">
      {(transportista, criticalDays, warningDays) => (
        <CarrierForm key={permits ?? "full"} documents={documents} transportista={transportista} criticalDays={criticalDays} warningDays={warningDays} />
      )}
    </FormGate>
  )
}

function CarrierForm({ documents, transportista, criticalDays, warningDays }: { documents: DocumentDefinition[]; transportista: Transportista; criticalDays?: number; warningDays?: number }) {
  const [carrier, setCarrier] = useState(transportista)
  const [completion, setCompletion] = useState<DocumentDefinition[] | null>(null)
  const [section, setSection] = useState<CarrierSection | null>(null)
  const read = (path: string) => readPath(carrier, path)
  const pending = documents.filter((document) => !isDocumentComplete(document, read))

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [section, completion])

  const returnToSummary = (updated: Transportista) => {
    setCarrier(updated)
    setSection(null)
    setCompletion(null)
  }

  if (section) {
    const status = typeof section === 'object' ? getDocumentStatus(section, read, warningDays, criticalDays) : null
    return (
      <CarrierSectionEditor
        key={typeof section === 'object' ? section.key : section}
        carrier={carrier}
        section={section}
        renewing={status !== null && status !== 'valid'}
        onBack={() => setSection(null)}
        onSave={returnToSummary}
      />
    )
  }

  const summary = (updated: Transportista, remaining: DocumentDefinition[]) => (
    <CarrierSummary
      carrier={updated}
      documents={documents}
      criticalDays={criticalDays}
      warningDays={warningDays}
      onOpen={(selected) => {
        returnToSummary(updated)
        setSection(selected)
      }}
      onComplete={remaining.length > 0 ? () => setCompletion(remaining) : undefined}
    />
  )
  if (!completion) return summary(carrier, pending)

  return (
    <DocumentWizard
      transportista={carrier}
      documents={completion}
      mode="complete"
      onExit={returnToSummary}
      renderDone={({ transportista: updated }) => summary(updated, [])}
      renderPaused={({ pending, review, transportista: updated }) => {
        return (
          <StateMessage
            as="h1"
            icon={PauseCircle}
            hue={44}
            title={pending === 1 ? 'Te falta un documento' : `Te faltan ${pending} documentos`}
            description="Lo que subiste ya está guardado. Cuando tengas el resto, entra de nuevo con este mismo link."
          >
            <Button onClick={review}>Seguir completando <ArrowRight /></Button>
            <Button variant="secondary" onClick={() => returnToSummary(updated)}>Volver al resumen</Button>
          </StateMessage>
        )
      }}
    />
  )
}
