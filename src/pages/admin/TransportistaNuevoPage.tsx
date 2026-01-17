import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useCreateTransportista } from '@/hooks/useTransportistas'
import { useAuth } from '@/hooks/useAuth'
import { ROUTES } from '@/config/constants'

const transportistaSchema = z.object({
  firstName: z.string().min(2, 'El nombre debe tener al menos 2 caracteres'),
  lastName: z.string().min(2, 'El apellido debe tener al menos 2 caracteres'),
  idNumber: z
    .string()
    .min(7, 'El DNI debe tener al menos 7 caracteres')
    .max(10, 'El DNI no puede tener más de 10 caracteres'),
  phone: z
    .string()
    .min(10, 'El número debe tener al menos 10 dígitos')
    .max(15, 'El número no puede tener más de 15 dígitos')
    .regex(/^\d+$/, 'Solo números, sin espacios ni guiones')
    .optional()
    .or(z.literal('')),
})

type TransportistaFormValues = z.infer<typeof transportistaSchema>

export function TransportistaNuevoPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const createTransportista = useCreateTransportista()

  const form = useForm<TransportistaFormValues>({
    resolver: zodResolver(transportistaSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      idNumber: '',
      phone: '',
    },
  })

  const onSubmit = async (data: TransportistaFormValues) => {
    if (!user) return

    try {
      const id = await createTransportista.mutateAsync({
        data,
        userId: user.uid,
      })
      toast.success('Transportista creado exitosamente')
      navigate(`${ROUTES.ADMIN_TRANSPORTISTAS}/${id}`)
    } catch (error) {
      toast.error('Error al crear el transportista')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate(ROUTES.ADMIN_TRANSPORTISTAS)}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Nuevo Transportista</h1>
          <p className="text-muted-foreground">
            Registra un nuevo transportista en el sistema
          </p>
        </div>
      </div>

      {/* Form */}
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Datos Personales</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre</FormLabel>
                      <FormControl>
                        <Input placeholder="Juan" {...field} />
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
                        <Input placeholder="Pérez" {...field} />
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
                      <Input placeholder="12345678" {...field} />
                    </FormControl>
                    <FormDescription>
                      Número de documento sin puntos ni espacios
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Celular</FormLabel>
                    <FormControl>
                      <div className="flex">
                        <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-muted-foreground text-sm">
                          +54
                        </span>
                        <Input
                          placeholder="1123456789"
                          className="rounded-l-none"
                          {...field}
                        />
                      </div>
                    </FormControl>
                    <FormDescription>
                      Número de celular sin el 0 ni el 15
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate(ROUTES.ADMIN_TRANSPORTISTAS)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={createTransportista.isPending}
                >
                  {createTransportista.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creando...
                    </>
                  ) : (
                    'Crear Transportista'
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}
