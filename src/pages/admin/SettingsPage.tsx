import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Save } from 'lucide-react'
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
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { useConfiguration, useUpdateConfiguration } from '@/hooks/useConfiguracion'

const configSchema = z.object({
  warningDays: z.number().min(1).max(365),
  criticalDays: z.number().min(1).max(30),
  companyName: z.string().min(2, 'El nombre debe tener al menos 2 caracteres'),
  publicWebEnabled: z.boolean(),
})

type ConfigFormValues = z.infer<typeof configSchema>

export function SettingsPage() {
  const { data: config, isLoading } = useConfiguration()
  const updateConfig = useUpdateConfiguration()

  const form = useForm<ConfigFormValues>({
    resolver: zodResolver(configSchema),
    defaultValues: {
      warningDays: 30,
      criticalDays: 7,
      companyName: 'Moove Logística',
      publicWebEnabled: true,
    },
  })

  useEffect(() => {
    if (config) {
      form.reset(config)
    }
  }, [config, form])

  const onSubmit = async (data: ConfigFormValues) => {
    try {
      await updateConfig.mutateAsync(data)
      toast.success('Configuración guardada')
    } catch (error) {
      toast.error('Error al guardar la configuración')
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Configuración</h1>
        <p className="text-muted-foreground">
          Ajusta las preferencias del sistema
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Alertas de vencimiento */}
          <Card>
            <CardHeader>
              <CardTitle>Alertas de Vencimiento</CardTitle>
              <CardDescription>
                Configura cuándo se muestran las alertas de documentos próximos a vencer
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="warningDays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Días para alerta temprana</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                        />
                      </FormControl>
                      <FormDescription>
                        Documentos que vencen dentro de estos días se marcan como "Por vencer"
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="criticalDays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Días para alerta crítica</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                        />
                      </FormControl>
                      <FormDescription>
                        Documentos que vencen dentro de estos días se marcan como "Crítico"
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Datos de la empresa */}
          <Card>
            <CardHeader>
              <CardTitle>Datos de la Empresa</CardTitle>
              <CardDescription>
                Información que se muestra en la web pública y PDFs
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="companyName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre de la empresa</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Web pública */}
          <Card>
            <CardHeader>
              <CardTitle>Web Pública</CardTitle>
              <CardDescription>
                Configuración de acceso público
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="publicWebEnabled"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Habilitar web pública</FormLabel>
                      <FormDescription>
                        Permite que los clientes vean la lista de transportistas activos
                      </FormDescription>
                    </div>
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Submit */}
          <div className="flex justify-end">
            <Button type="submit" disabled={updateConfig.isPending}>
              {updateConfig.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Guardar Configuración
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
