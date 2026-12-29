import { CloudOff, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { StateMessage } from './StateMessage'

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <StateMessage
      icon={CloudOff}
      hue={22}
      title="No pudimos cargar los datos"
      description="Revisa tu conexión a internet y vuelve a intentarlo."
    >
      <Button onClick={onRetry}>
        <RotateCw />
        Reintentar
      </Button>
    </StateMessage>
  )
}
