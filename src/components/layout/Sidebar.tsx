import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  AlertTriangle,
  Calendar,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
import { ROUTES } from '@/config/constants'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'

const navItems = [
  {
    label: 'Dashboard',
    icon: LayoutDashboard,
    href: ROUTES.ADMIN,
  },
  {
    label: 'Transportistas',
    icon: Users,
    href: ROUTES.ADMIN_TRANSPORTISTAS,
  },
  {
    label: 'Vencimientos',
    icon: AlertTriangle,
    href: ROUTES.ADMIN_EXPIRATIONS,
  },
  {
    label: 'Calendario',
    icon: Calendar,
    href: ROUTES.ADMIN_CALENDAR,
  },
  {
    label: 'Configuración',
    icon: Settings,
    href: ROUTES.ADMIN_SETTINGS,
  },
]

export function Sidebar() {
  const [isOpen, setIsOpen] = useState(false)
  const { logout, userData } = useAuth()
  const location = useLocation()

  const isActiveLink = (href: string) => {
    if (href === ROUTES.ADMIN) {
      return location.pathname === href
    }
    return location.pathname.startsWith(href)
  }

  return (
    <>
      {/* Mobile menu button */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-4 left-4 z-50 md:hidden"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed left-0 top-0 z-40 h-screen w-64 transform border-r border-moove-border bg-moove-surface transition-transform md:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center justify-center border-b border-moove-border">
            <h1 className="text-2xl font-bold text-primary">MOOVE</h1>
          </div>

          {/* Navigation */}
          <ScrollArea className="flex-1 py-4">
            <nav className="space-y-1 px-3">
              {navItems.map((item) => (
                <NavLink
                  key={item.href}
                  to={item.href}
                  onClick={() => setIsOpen(false)}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                    isActiveLink(item.href)
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </ScrollArea>

          {/* User section */}
          <div className="border-t border-moove-border p-4">
            {userData && (
              <div className="mb-3 text-sm">
                <p className="font-medium truncate">{userData.name}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {userData.email}
                </p>
              </div>
            )}
            <Separator className="my-3" />
            <Button
              variant="ghost"
              className="w-full justify-start text-muted-foreground hover:text-foreground"
              onClick={logout}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Cerrar Sesión
            </Button>
          </div>
        </div>
      </aside>
    </>
  )
}
