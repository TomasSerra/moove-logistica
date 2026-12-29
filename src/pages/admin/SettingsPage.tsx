import type { ReactNode } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlarmClock, Building2, Clock, LoaderCircle, LogOut, Palette, Save, type LucideIcon } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { IconTile } from '@/components/common/IconTile'
import { LoadError } from '@/components/common/LoadError'
import { PageHeader } from '@/components/common/PageHeader'
import { ListSkeleton } from '@/components/common/Skeleton'
import { ThemeSwitcher } from '@/components/common/ThemeSwitcher'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/hooks/useAuth'
import { useConfiguration, useUpdateConfiguration } from '@/hooks/useConfiguracion'
import type { Configuration } from '@/types/configuracion'

const days = (max: number) =>
  z
    .number({ error: 'Escribe una cantidad de días.' })
    .min(1, 'Tiene que ser al menos 1 día.')
    .max(max, `Puede ser hasta ${max} días.`)

const configSchema = z.object({
  warningDays: days(365),
  criticalDays: days(30),
  companyName: z.string().trim().min(2, 'Escribe el nombre, con al menos 2 letras.'),
})

type ConfigFormValues = z.infer<typeof configSchema>

export function SettingsPage() {
  const { data: config, isLoading, refetch } = useConfiguration()
  const { userData, logout } = useAuth()

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <PageHeader title="Configuración" />

      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : config ? (
        <ConfigurationForm config={config} />
      ) : (
        <LoadError onRetry={() => void refetch()} />
      )}

      <Group title="Tu cuenta" description="Solo para ti, en este dispositivo.">
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <RowText icon={Palette} title="Tema" />
          <ThemeSwitcher />
        </div>
        <div className="flex items-center justify-between gap-4 p-4 sm:p-5">
          <div className="min-w-0">
            <p className="truncate font-semibold">{userData?.name}</p>
            <p className="truncate text-sm text-muted-foreground">{userData?.email}</p>
          </div>
          <Button variant="secondary" onClick={() => void logout()}>
            <LogOut />
            Cerrar sesión
          </Button>
        </div>
      </Group>
    </div>
  )
}

function ConfigurationForm({ config }: { config: Configuration }) {
  const updateConfig = useUpdateConfiguration()
  const form = useForm<ConfigFormValues>({
    resolver: zodResolver(configSchema),
    mode: 'onTouched',
    // `values` keeps the form in step with what is stored, also after saving.
    values: config,
  })

  const onSubmit = async (data: ConfigFormValues) => {
    try {
      await updateConfig.mutateAsync(data)
      toast.success('Configuración guardada')
    } catch {
      toast.error('No pudimos guardar los cambios. Vuelve a intentarlo.')
    }
  }

  const daysField = (name: 'warningDays' | 'criticalDays', icon: LucideIcon, hue: number, title: string, help: string) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className="space-y-0 p-4 sm:p-5">
          <div className="flex items-center gap-3 sm:gap-4">
            <IconTile icon={icon} hue={hue} size="sm" />
            <div className="min-w-0 flex-1">
              <FormLabel className="text-[0.9375rem] font-semibold">{title}</FormLabel>
              <FormDescription>{help}</FormDescription>
            </div>
            <div className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
              <FormControl>
                <Input
                  type="number"
                  inputMode="numeric"
                  className="!w-16 px-2 text-center tabular-nums sm:!w-20"
                  {...field}
                  value={Number.isNaN(field.value) ? '' : field.value}
                  onChange={(event) => field.onChange(event.target.valueAsNumber)}
                />
              </FormControl>
              días
            </div>
          </div>
          <FormMessage className="pt-2 text-right" />
        </FormItem>
      )}
    />
  )

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <Group title="Empresa y alertas" description="Se aplica a todas las personas que usan el panel.">
          {daysField('warningDays', Clock, 44, 'Por vencer', 'Con cuánta anticipación avisar.')}
          {daysField('criticalDays', AlarmClock, 22, 'Crítico', 'Desde cuándo es urgente.')}
          <FormField
            control={form.control}
            name="companyName"
            render={({ field }) => (
              <FormItem className="p-4 sm:p-5">
                <div className="flex items-center gap-4 max-sm:flex-wrap">
                  <IconTile icon={Building2} size="sm" variant="flat" />
                  <FormLabel className="flex-1 text-[0.9375rem] font-semibold">Nombre de la empresa</FormLabel>
                  <FormControl>
                    <Input autoComplete="organization" className="sm:!w-72" {...field} />
                  </FormControl>
                </div>
                <FormMessage className="sm:text-right" />
              </FormItem>
            )}
          />
          <div className="flex justify-end p-4 sm:p-5">
            <Button type="submit" className="max-sm:w-full" disabled={updateConfig.isPending || !form.formState.isDirty}>
              {updateConfig.isPending ? <LoaderCircle className="animate-spin" /> : <Save />}
              {updateConfig.isPending ? 'Guardando…' : 'Guardar cambios'}
            </Button>
          </div>
        </Group>
      </form>
    </Form>
  )
}

function Group({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section>
      <div className="mb-3 px-1">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <Card className="divide-y divide-border/60">{children}</Card>
    </section>
  )
}

function RowText({ icon, title }: { icon: LucideIcon; title: string }) {
  return (
    <span className="flex items-center gap-4 font-semibold">
      <IconTile icon={icon} size="sm" variant="flat" />
      {title}
    </span>
  )
}
