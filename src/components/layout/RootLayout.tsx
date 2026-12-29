import { useEffect, useRef } from 'react'
import { Outlet, ScrollRestoration, useLocation, useNavigation } from 'react-router-dom'
import { Toaster } from 'sonner'
import { Truck } from '@/components/brand/Truck'
import { ROUTES } from '@/config/constants'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/hooks/useTheme'
import { hideSplash } from '@/lib/splash'

export function RootLayout() {
  const { pathname } = useLocation()
  const { loading } = useAuth()
  const { theme } = useTheme()
  const navigating = useNavigation().state === 'loading'

  // Only these screens depend on the session; the rest shows without waiting for it.
  const waiting = loading && (pathname.startsWith(ROUTES.ADMIN) || pathname === ROUTES.LOGIN)
  useEffect(() => {
    if (!waiting) hideSplash()
  }, [waiting])

  const previousPath = useRef(pathname)
  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    document.getElementById('main')?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <>
      <Outlet />
      <ScrollRestoration />
      {navigating && (
        <div
          role="status"
          className="pointer-events-none fixed left-1/2 top-[max(1rem,env(safe-area-inset-top))] z-50 -ml-14 flex w-28 justify-center overflow-hidden rounded-full border border-border/70 bg-popover px-4 py-2 text-brand shadow-float duration-200 animate-in fade-in fill-mode-backwards [animation-delay:300ms]"
        >
          <Truck driving road className="!w-14" />
          <span className="sr-only">Cargando…</span>
        </div>
      )}
      <Toaster
        position="top-center"
        theme={theme}
        offset={{ top: 'max(1rem, env(safe-area-inset-top))' }}
        mobileOffset={{ top: 'max(1rem, env(safe-area-inset-top))' }}
        toastOptions={{
          classNames: {
            toast: '!rounded-2xl !border-border/70 !bg-popover !text-popover-foreground !shadow-float !text-sm',
            success: '[&_[data-icon]]:!text-status-valid',
            error: '[&_[data-icon]]:!text-status-expired',
          },
        }}
      />
    </>
  )
}
