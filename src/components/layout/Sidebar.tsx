import { LogOut } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { Logo } from '@/components/brand/Logo'
import { ThemeSwitcher } from '@/components/common/ThemeSwitcher'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@/config/constants'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'
import { NAV_ITEMS } from './navigation'

export function Sidebar() {
  const { logout, userData } = useAuth()

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border/70 bg-card px-4 pb-5 pt-6 lg:flex">
      <Link
        to={ROUTES.ADMIN}
        viewTransition
        aria-label="Moove Logística, inicio"
        className="self-start rounded-xl px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Logo />
      </Link>

      <nav aria-label="Principal" className="mt-8 flex-1 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ label, icon: Icon, href, end }) => (
          <NavLink
            key={href}
            to={href}
            end={end}
            viewTransition
            className={({ isActive }) =>
              cn(
                'group flex h-11 items-center gap-3 rounded-2xl px-2 text-[0.9375rem] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isActive
                  ? 'bg-secondary font-semibold text-foreground'
                  : 'font-medium text-muted-foreground hover:bg-accent hover:text-foreground'
              )
            }
          >
            {({ isActive }) => (
              <>
                <span className={cn('grid size-8 place-items-center rounded-[0.65rem]', isActive && 'tile-3d')}>
                  <Icon className="size-[1.15rem]" aria-hidden="true" />
                </span>
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-4 border-t border-border/70 pt-5">
        <ThemeSwitcher iconOnly />
        <div className="flex items-center gap-2 pl-2">
          <div className="min-w-0 flex-1 text-sm">
            <p className="truncate font-semibold">{userData?.name}</p>
            <p className="truncate text-xs text-muted-foreground">{userData?.email}</p>
          </div>
          <Button variant="ghost" size="icon" aria-label="Cerrar sesión" title="Cerrar sesión" onClick={() => void logout()}>
            <LogOut />
          </Button>
        </div>
      </div>
    </aside>
  )
}
