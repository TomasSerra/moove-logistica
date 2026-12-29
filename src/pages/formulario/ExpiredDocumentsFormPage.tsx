import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { StateMessage } from '@/components/common/StateMessage'
import { FormGate } from '@/components/formulario/FormGate'
import { FormCenter, FormShell } from '@/components/formulario/FormShell'
import { RenewalIntro, RenewalWizard } from '@/components/formulario/Renewal'
import { getDocumentsToRenew } from '@/lib/documents'
import type { Transportista } from '@/types/transportista'

export function ExpiredDocumentsFormPage() {
  return (
    <FormGate purpose="Confirma tu DNI para renovar la documentación vencida.">
      {(transportista, criticalDays) => <RenewDocuments transportista={transportista} criticalDays={criticalDays} />}
    </FormGate>
  )
}

function RenewDocuments({ transportista, criticalDays }: { transportista: Transportista; criticalDays?: number }) {
  const [documents] = useState(() => getDocumentsToRenew(transportista, criticalDays))
  const [started, setStarted] = useState(false)

  if (started) return <RenewalWizard transportista={transportista} documents={documents} />

  return (
    <FormShell>
      <FormCenter>
        {documents.length === 0 ? (
          <StateMessage
            as="h1"
            icon={ShieldCheck}
            hue={140}
            title="Todo en orden"
            description="No tienes documentos vencidos ni a punto de vencer."
          />
        ) : (
          <RenewalIntro
            transportista={transportista}
            documents={documents}
            criticalDays={criticalDays}
            onStart={() => setStarted(true)}
          />
        )}
      </FormCenter>
    </FormShell>
  )
}
