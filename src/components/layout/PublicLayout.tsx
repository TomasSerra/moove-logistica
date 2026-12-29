import { LogIn } from 'lucide-react'
import { Link, Outlet } from 'react-router-dom'
import { Logo } from '@/components/brand/Logo'
import { ThemeSwitcher } from '@/components/common/ThemeSwitcher'
import { ROUTES } from '@/config/constants'

export function PublicLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bar-glass sticky top-0 z-30 border-b border-border/60 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link
            to={ROUTES.HOME}
            viewTransition
            aria-label="Moove Logística, inicio"
            className="rounded-xl py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Logo />
          </Link>
          <Link
            to={ROUTES.LOGIN}
            viewTransition
            className="inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold text-muted-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-4"
          >
            <LogIn className="size-[1.125rem]" aria-hidden="true" />
            <span className="max-sm:sr-only">Ingresar</span>
          </Link>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 outline-none sm:px-6 sm:py-12">
        <Outlet />
      </main>

      <footer className="border-t border-border/60 pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 sm:flex-row sm:px-6">
          <p className="text-sm text-muted-foreground">© {new Date().getFullYear()} Moove Logística</p>
          <ThemeSwitcher iconOnly />
        </div>
      </footer>
    </div>
  )
}
