import { useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'moove-theme'
const THEME_COLOR: Record<Theme, string> = { light: '#f4f6f3', dark: '#141514' }

const listeners = new Set<() => void>()

function readStored(): Theme | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored === 'light' || stored === 'dark' ? stored : null
  } catch {
    return null
  }
}

// Until someone chooses, start from the device's theme, like the script in index.html.
let theme: Theme = readStored() ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

function apply(next: Theme) {
  theme = next
  document.documentElement.classList.toggle('dark', next === 'dark')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[next])
  listeners.forEach((notify) => notify())
}

window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY) return
  const stored = readStored()
  if (stored) apply(stored)
})

function setTheme(next: Theme) {
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // Storage blocked: the choice still applies until the page is closed.
  }
  apply(next)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useTheme() {
  return { theme: useSyncExternalStore(subscribe, () => theme), setTheme } as const
}
