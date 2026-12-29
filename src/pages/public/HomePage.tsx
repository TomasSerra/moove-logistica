import { Link2 } from 'lucide-react'
import { Truck } from '@/components/brand/Truck'

export function HomePage() {
  return (
    <div className="space-y-16 sm:space-y-24">
      <section className="grid items-center gap-10 sm:pt-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pt-12">
        <div className="animate-rise max-lg:text-center">
          <h1 className="text-[clamp(2.25rem,7vw,4.25rem)] font-bold leading-[1.02] tracking-[-0.03em] lg:text-[clamp(2.75rem,4.6vw,4.25rem)]">
            Transportistas con los papeles al día
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground sm:text-xl lg:mx-0">
            Controlamos la documentación y los vencimientos de cada transportista antes de que salga a la ruta.
          </p>
        </div>
        <Truck driving road className="truck-enter mx-auto !w-[min(78%,26rem)] text-brand max-lg:order-first" />
      </section>

      <section className="flex flex-col items-start gap-5 rounded-[2rem] bg-primary p-6 text-primary-foreground sm:flex-row sm:items-center sm:p-9">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary-foreground text-primary">
          <Link2 className="size-7" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">¿Eres transportista?</h2>
          <p className="mt-1 max-w-2xl opacity-85">
            Carga tu documentación desde el link personal que te envió Moove. Si no lo tienes, pídeselo a tu administrador.
          </p>
        </div>
      </section>
    </div>
  )
}
