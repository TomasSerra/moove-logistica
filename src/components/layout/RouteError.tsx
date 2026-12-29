import { useEffect } from 'react'
import { CloudOff, House, MapPinOff, RotateCw } from 'lucide-react'
import { isRouteErrorResponse, useRouteError } from 'react-router-dom'
import { StateMessage } from '@/components/common/StateMessage'
import { Button } from '@/components/ui/button'
import { hideSplash } from '@/lib/splash'

/** Unknown addresses, and screens that failed to download or crashed. */
export function RouteError() {
  const error = useRouteError()
  const notFound = isRouteErrorResponse(error) && error.status === 404

  useEffect(() => {
    hideSplash()
    if (!notFound) console.error(error)
  }, [error, notFound])

  return (
    <main id="main" className="grid min-h-dvh place-items-center p-4">
      {notFound ? (
        <StateMessage as="h1" icon={MapPinOff} title="Esta página no existe" description="Puede que el link esté incompleto o haya cambiado.">
          <Button asChild>
            <a href="/">
              <House />
              Ir al inicio
            </a>
          </Button>
        </StateMessage>
      ) : (
        <StateMessage
          as="h1"
          icon={CloudOff}
          hue={22}
          title="No pudimos abrir esta pantalla"
          description="Revisa tu conexión a internet y vuelve a cargarla."
        >
          <Button onClick={() => window.location.reload()}>
            <RotateCw />
            Volver a cargar
          </Button>
        </StateMessage>
      )}
    </main>
  )
}
