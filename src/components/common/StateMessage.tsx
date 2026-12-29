import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { IconTile } from './IconTile'
import { cn } from '@/lib/utils'

interface StateMessageProps {
  icon?: LucideIcon
  hue?: number
  illustration?: ReactNode
  title: string
  /** Use h1 when the message is the whole page. */
  as?: 'h1' | 'h2'
  description?: string
  children?: ReactNode
  className?: string
}

/** Empty, error and completion states share one layout: picture, what happened, what to do. */
export function StateMessage({ icon, hue, illustration, title, as: Heading = 'h2', description, children, className }: StateMessageProps) {
  return (
    <div className={cn('mx-auto flex max-w-sm animate-rise flex-col items-center px-4 py-10 text-center', className)}>
      {illustration ?? (icon && <IconTile icon={icon} hue={hue} size="lg" />)}
      <Heading className="mt-6 text-xl font-semibold tracking-tight">{title}</Heading>
      {description && <p className="mt-2 text-muted-foreground">{description}</p>}
      {children && <div className="mt-6 flex w-full flex-col items-center gap-3">{children}</div>}
    </div>
  )
}
