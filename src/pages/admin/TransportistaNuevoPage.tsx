import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, LoaderCircle } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { PageHeader } from '@/components/common/PageHeader'
import { PhoneInput } from '@/components/common/PhoneInput'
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
import { ROUTES } from '@/config/constants'
import { useAuth } from '@/hooks/useAuth'
import { useCreateTransportista } from '@/hooks/useTransportistas'
import { normalizeIdNumber } from '@/lib/documents'
import { getIdNumberError } from '@/lib/id-number'
import { getPhoneError } from '@/lib/phone'

const transportistaSchema = z.object({
  firstName: z.string().trim().min(2, 'Escribe el nombre, con al menos 2 letras.'),
  lastName: z.string().trim().min(2, 'Escribe el apellido, con al menos 2 letras.'),
  idNumber: z.string().superRefine((idNumber, context) => {
    const message = getIdNumberError(idNumber)
    if (message) context.addIssue({ code: 'custom', message })
  }),
  phone: z.string().superRefine((phone, context) => {
    const message = getPhoneError(phone)
    if (message) context.addIssue({ code: 'custom', message })
  }),
})

type TransportistaFormValues = z.infer<typeof transportistaSchema>

export function TransportistaNuevoPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const createTransportista = useCreateTransportista()

  const form = useForm<TransportistaFormValues>({
    resolver: zodResolver(transportistaSchema),
    mode: 'onTouched',
    defaultValues: { firstName: '', lastName: '', idNumber: '', phone: '' },
  })

  const onSubmit = async (data: TransportistaFormValues) => {
    if (!user) return
    try {
      const id = await createTransportista.mutateAsync({ data, userId: user.uid })
      toast.success('Transportista creado', { description: 'Copia su link y envíaselo para que cargue los documentos.' })
      navigate(`${ROUTES.ADMIN_TRANSPORTISTAS}/${id}`, { viewTransition: true })
    } catch {
      toast.error('No pudimos crear el transportista. Vuelve a intentarlo.')
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Nuevo transportista"
        description="Con estos datos generamos el link para que cargue su documentación."
        back={{ to: ROUTES.ADMIN_TRANSPORTISTAS, label: 'Transportistas' }}
      />

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <Card className="space-y-5 p-5 sm:p-7">
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre</FormLabel>
                    <FormControl>
                      <Input autoComplete="off" autoCapitalize="words" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Apellido</FormLabel>
                    <FormControl>
                      <Input autoComplete="off" autoCapitalize="words" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="idNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>DNI</FormLabel>
                  <FormControl>
                    <Input
                      inputMode="numeric"
                      autoComplete="off"
                      className="tabular-nums"
                      {...field}
                      onChange={(event) => field.onChange(normalizeIdNumber(event.target.value))}
                    />
                  </FormControl>
                  <FormDescription>El transportista lo usa para entrar a su formulario.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Celular <span className="font-normal text-muted-foreground">(opcional)</span>
                  </FormLabel>
                  <FormControl>
                    <PhoneInput
                      autoComplete="off"
                      {...field}
                      onChange={(event) => field.onChange(event.target.value.replace(/\D/g, ''))}
                    />
                  </FormControl>
                  <FormDescription>Sin el 0 ni el 15.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </Card>

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button asChild variant="ghost" size="lg">
              <Link to={ROUTES.ADMIN_TRANSPORTISTAS} viewTransition>
                Cancelar
              </Link>
            </Button>
            <Button type="submit" size="lg" disabled={createTransportista.isPending}>
              {createTransportista.isPending ? 'Creando…' : 'Crear transportista'}
              {createTransportista.isPending ? <LoaderCircle className="animate-spin" /> : <ArrowRight />}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
