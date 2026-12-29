import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

interface PageHeaderProps {
  title: string
  description?: string
  back?: { to: string; label: string }
  children?: ReactNode
}

export function PageHeader({ title, description, back, children }: PageHeaderProps) {
  return (
    <header>
      {back && <BackLink {...back} />}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          {description && <p className="mt-1 text-muted-foreground">{description}</p>}
        </div>
        {children && <div className="flex shrink-0 flex-wrap gap-2 max-sm:[&>*]:flex-1">{children}</div>}
      </div>
    </header>
  )
}

export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      viewTransition
      className="-ml-2 mb-2 inline-flex h-11 items-center gap-1 rounded-full pl-1 pr-3 text-sm font-semibold text-brand transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ChevronLeft className="size-5" aria-hidden="true" />
      {label}
    </Link>
  )
}
