import { Moon, Sun } from 'lucide-react'
import { SegmentedControl, type Segment } from './SegmentedControl'
import { useTheme, type Theme } from '@/hooks/useTheme'

const OPTIONS: Segment<Theme>[] = [
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Oscuro', icon: Moon },
]

export function ThemeSwitcher({ iconOnly = false, className }: { iconOnly?: boolean; className?: string }) {
  const { theme, setTheme } = useTheme()
  return (
    <SegmentedControl
      label="Tema de la interfaz"
      segments={OPTIONS}
      value={theme}
      onChange={setTheme}
      iconOnly={iconOnly}
      className={className}
    />
  )
}
