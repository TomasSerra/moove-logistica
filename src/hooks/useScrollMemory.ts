import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

const positions = new Map<string, number>()

/**
 * `<ScrollRestoration>` for a screen that scrolls inside an element instead of the window:
 * new screens open at the top and going back returns to where you were.
 */
export function useScrollMemory<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const { key, pathname } = useLocation()
  const navigationType = useNavigationType()
  const previousPath = useRef(pathname)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return

    // Changing only the query (filters, an open document) keeps the position.
    if (previousPath.current !== pathname) {
      previousPath.current = pathname
      element.scrollTop = navigationType === 'POP' ? (positions.get(key) ?? 0) : 0
    }

    const save = () => positions.set(key, element.scrollTop)
    save()
    element.addEventListener('scroll', save, { passive: true })
    return () => element.removeEventListener('scroll', save)
  }, [key, pathname, navigationType])

  return ref
}
