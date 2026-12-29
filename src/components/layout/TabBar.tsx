import { NavLink, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { NAV_ITEMS } from './navigation'

/** Floating bar for phones. The screen scrolls behind it, inside `<main>`, so it never moves. */
export function TabBar({ onReselect }: { onReselect: () => void }) {
  const { pathname } = useLocation()
  const activeIndex = NAV_ITEMS.findIndex(({ href, end }) =>
    end ? pathname.replace(/\/$/, '') === href : pathname === href || pathname.startsWith(`${href}/`)
  )

  return (
    <nav
      aria-label="Principal"
      className="tab-bar fixed inset-x-4 bottom-[--tabbar-gap] z-30 mx-auto h-[--tabbar-height] max-w-sm touch-none select-none rounded-full p-1.5 lg:hidden"
    >
      <ul className="relative grid h-full grid-cols-4">
        <li
          role="presentation"
          className={cn(
            'pointer-events-none absolute inset-y-0 left-0 grid w-1/4 place-items-center transition-[transform,opacity] duration-300 ease-out',
            activeIndex < 0 && 'opacity-0'
          )}
          style={{ transform: `translateX(${Math.max(activeIndex, 0) * 100}%)` }}
        >
          <span className="tab-bar-thumb aspect-square h-full rounded-full" />
        </li>
        {NAV_ITEMS.map(({ label, icon: Icon, href, end }) => (
          <li key={href} className="relative">
            <NavLink
              to={href}
              end={end}
              viewTransition
              draggable={false}
              aria-label={label}
              onClick={(event) => {
                if (pathname !== href) return
                // Already here: go back to the top instead of navigating again.
                event.preventDefault()
                onReselect()
              }}
              className={({ isActive }) =>
                cn(
                  'grid h-full place-items-center rounded-full transition-[color,transform] duration-200 [-webkit-touch-callout:none] active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                  isActive ? 'text-foreground' : 'text-muted-foreground'
                )
              }
            >
              <Icon className="size-6" aria-hidden="true" />
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
