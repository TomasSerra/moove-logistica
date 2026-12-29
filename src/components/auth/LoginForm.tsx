import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, LoaderCircle, LogIn, TriangleAlert } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { useAuth, useLogin } from '@/hooks/useAuth'

const loginSchema = z.object({
  email: z.string().email('Escribe un email válido.'),
  password: z.string().min(6, 'La contraseña tiene al menos 6 caracteres.'),
})

type LoginFormValues = z.infer<typeof loginSchema>

/** Signing in changes the session, and LoginPage redirects once the profile is ready. */
export function LoginForm() {
  const { login, isLoading, error } = useLogin()
  const { user } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const busy = isLoading || !!user

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  return (
    <Card className="p-5 sm:p-7">
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(({ email, password }) => login(email, password))}
          noValidate
          className="space-y-5"
        >
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input type="email" inputMode="email" autoComplete="username" autoCapitalize="none" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Contraseña</FormLabel>
                <div className="relative">
                  <FormControl>
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      className="pr-12"
                      {...field}
                    />
                  </FormControl>
                  <button
                    type="button"
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-0.5 top-0.5 grid size-11 place-items-center rounded-xl text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                  </button>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {error && (
            <p
              role="alert"
              className="flex items-center gap-2 rounded-2xl bg-status-expired/10 px-4 py-3 text-sm font-medium text-status-expired"
            >
              <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? <LoaderCircle className="animate-spin" /> : <LogIn />}
            {busy ? 'Ingresando…' : 'Ingresar'}
          </Button>
        </form>
      </Form>
    </Card>
  )
}
