import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/hooks/useTheme'

/** Compact version of ThemeSwitcher: the icon is the current theme, pressing it changes to the other. */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  const label = next === 'dark' ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro'
  const Icon = theme === 'dark' ? Moon : Sun
  return (
    <Button type="button" variant="ghost" size="icon" aria-label={label} title={label} onClick={() => setTheme(next)}>
      <Icon key={theme} className="animate-in spin-in-45 zoom-in-50 duration-300" />
    </Button>
  )
}
