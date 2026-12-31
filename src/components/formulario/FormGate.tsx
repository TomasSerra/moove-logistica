import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowRight, Link2Off, LoaderCircle } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { Truck } from '@/components/brand/Truck'
import { StateMessage } from '@/components/common/StateMessage'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { normalizeIdNumber } from '@/lib/documents'
import { openForm } from '@/lib/firebase/form-session'
import type { Transportista } from '@/types/transportista'
import { FormCenter, FormShell } from './FormShell'

interface FormGateProps {
  /** Why the carrier is here, shown under the greeting. */
  purpose: string
  children: (transportista: Transportista, criticalDays?: number, warningDays?: number) => ReactNode
}

/** Asks for the ID number, and shows the form once the server has checked it. */
export function FormGate(props: FormGateProps) {
  const { uniqueLink = '' } = useParams<{ uniqueLink: string }>()
  return <Gate key={uniqueLink} uniqueLink={uniqueLink} {...props} />
}

function Gate({ uniqueLink, purpose, children }: FormGateProps & { uniqueLink: string }) {
  const [access, setAccess] = useState<{ transportista: Transportista; criticalDays?: number; warningDays?: number } | null>(null)
  const [isBroken, setIsBroken] = useState(false)

  if (access) return children(access.transportista, access.criticalDays, access.warningDays)

  return (
    <FormShell>
      <FormCenter>
        {isBroken ? (
          <StateMessage
            as="h1"
            icon={Link2Off}
            hue={4}
            title="Este link no funciona"
            description="Puede estar incompleto o haber sido dado de baja. Pídele uno nuevo a tu administrador."
          />
        ) : (
          <IdCheck
            uniqueLink={uniqueLink}
            purpose={purpose}
            onVerified={(transportista, criticalDays, warningDays) => setAccess({ transportista, criticalDays, warningDays })}
            onBrokenLink={() => setIsBroken(true)}
          />
        )}
      </FormCenter>
    </FormShell>
  )
}

const ERRORS = {
  mismatch: 'Ese DNI no coincide con el registrado. Revísalo e intenta de nuevo.',
  locked: 'Hubo demasiados intentos. Espera 15 minutos y vuelve a probar.',
  failed: 'No pudimos abrir el formulario. Revisa tu conexión y vuelve a intentarlo.',
}

function IdCheck({
  uniqueLink,
  purpose,
  onVerified,
  onBrokenLink,
}: {
  uniqueLink: string
  purpose: string
  onVerified: (transportista: Transportista, criticalDays?: number, warningDays?: number) => void
  onBrokenLink: () => void
}) {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [isChecking, setIsChecking] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (isChecking) return
    const typed = normalizeIdNumber(value)
    if (!typed) {
      setError('Escribe tu número de DNI.')
      inputRef.current?.focus()
      return
    }

    setError('')
    setIsChecking(true)
    const access = await openForm(uniqueLink, typed)
    setIsChecking(false)

    if (access.status === 'open') onVerified(access.transportista, access.criticalDays, access.warningDays)
    else if (access.status === 'broken-link') onBrokenLink()
    else {
      setError(ERRORS[access.status])
      inputRef.current?.focus()
    }
  }

  return (
    <div className="animate-rise">
      <Truck road className="truck-enter mx-auto !w-44 text-brand" />
      <h1 className="mt-8 text-center text-3xl font-bold tracking-tight">Tu documentación</h1>
      <p className="mt-2 text-center text-muted-foreground">{purpose}</p>

      <form
        onSubmit={(event) => void submit(event)}
        noValidate
        className="mt-8 rounded-3xl border border-border/70 bg-card p-5 shadow-soft sm:p-6"
      >
        <Label htmlFor="dni" className="font-semibold">
          Número de DNI
        </Label>
        <Input
          ref={inputRef}
          id="dni"
          inputMode="numeric"
          autoComplete="off"
          placeholder="Ej.: 28456123"
          maxLength={12}
          value={value}
          readOnly={isChecking}
          onChange={(event) => {
            setValue(event.target.value)
            setError('')
          }}
          aria-invalid={!!error}
          aria-describedby="dni-note"
          className="mt-2 text-lg tabular-nums"
        />
        <p
          id="dni-note"
          role={error ? 'alert' : undefined}
          className={error ? 'mt-2 text-sm font-medium text-status-expired' : 'mt-2 text-sm text-muted-foreground'}
        >
          {error || 'Lo usamos para confirmar que eres tú.'}
        </p>
        <Button type="submit" size="lg" className="mt-5 w-full" disabled={isChecking}>
          {isChecking ? 'Verificando…' : 'Continuar'}
          {isChecking ? <LoaderCircle className="animate-spin" /> : <ArrowRight />}
        </Button>
      </form>
    </div>
  )
}
