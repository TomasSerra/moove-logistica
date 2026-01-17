import { Link } from 'react-router-dom'
import { Truck, Shield, FileCheck, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ROUTES } from '@/config/constants'

export function HomePage() {
  return (
    <div className="space-y-16 py-8">
      {/* Hero */}
      <section className="text-center space-y-6">
        <h1 className="text-4xl md:text-6xl font-bold">
          <span className="text-primary">Moove</span> Logística
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Sistema de gestión de transportistas con documentación verificada y actualizada
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link to={ROUTES.TRANSPORTISTAS_PUBLIC}>
            <Button size="lg">
              Ver Transportistas
            </Button>
          </Link>
          <Link to={ROUTES.LOGIN}>
            <Button variant="outline" size="lg">
              Acceso Administradores
            </Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-moove-surface border-moove-border">
          <CardContent className="pt-6 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Truck className="h-6 w-6 text-primary" />
            </div>
            <h3 className="font-semibold mb-2">Transportistas Verificados</h3>
            <p className="text-sm text-muted-foreground">
              Todos nuestros transportistas cuentan con documentación completa y verificada
            </p>
          </CardContent>
        </Card>

        <Card className="bg-moove-surface border-moove-border">
          <CardContent className="pt-6 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Shield className="h-6 w-6 text-primary" />
            </div>
            <h3 className="font-semibold mb-2">Documentación al Día</h3>
            <p className="text-sm text-muted-foreground">
              Control automático de vencimientos de licencias, seguros y habilitaciones
            </p>
          </CardContent>
        </Card>

        <Card className="bg-moove-surface border-moove-border">
          <CardContent className="pt-6 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <FileCheck className="h-6 w-6 text-primary" />
            </div>
            <h3 className="font-semibold mb-2">Fichas Descargables</h3>
            <p className="text-sm text-muted-foreground">
              Descarga la ficha completa de cada transportista en formato PDF
            </p>
          </CardContent>
        </Card>

        <Card className="bg-moove-surface border-moove-border">
          <CardContent className="pt-6 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Users className="h-6 w-6 text-primary" />
            </div>
            <h3 className="font-semibold mb-2">Acceso Público</h3>
            <p className="text-sm text-muted-foreground">
              Consulta la información de nuestros transportistas de forma pública y transparente
            </p>
          </CardContent>
        </Card>
      </section>

      {/* CTA */}
      <section className="text-center py-12 bg-moove-surface rounded-2xl">
        <h2 className="text-2xl font-bold mb-4">¿Eres transportista?</h2>
        <p className="text-muted-foreground mb-6">
          Si tienes un link de formulario proporcionado por Moove, puedes actualizar tu documentación
        </p>
        <p className="text-sm text-muted-foreground">
          Contacta a tu administrador para obtener tu link de acceso
        </p>
      </section>
    </div>
  )
}
