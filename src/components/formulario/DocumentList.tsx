import { Check, ChevronRight, CircleDashed } from 'lucide-react'
import { IconTile } from '@/components/common/IconTile'
import { SECTIONS, type DocumentDefinition } from '@/config/documents'
import { cn } from '@/lib/utils'

interface DocumentListProps {
  documents: DocumentDefinition[]
  currentKey?: string
  isDone: (definition: DocumentDefinition) => boolean
  disabled?: boolean
  onSelect: (index: number) => void
}

export function DocumentList({ documents, currentKey, isDone, disabled, onSelect }: DocumentListProps) {
  const all = documents.map((definition, index) => ({ definition, index }))
  const sections = SECTIONS.map((section) => ({
    ...section,
    items: all.filter(({ definition }) => definition.section === section.key),
  })).filter((section) => section.items.length > 0)

  return (
    <div className="space-y-5">
      {sections.map(({ key, label, items }) => (
        <section key={key} aria-label={label}>
          <h2 className="mb-1 px-2 text-sm font-medium text-muted-foreground">{label}</h2>
          <ul className="space-y-0.5">
            {items.map(({ definition, index }) => {
              const done = isDone(definition)
              const current = definition.key === currentKey
              return (
                <li key={definition.key}>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-current={current ? 'step' : undefined}
                    onClick={() => onSelect(index)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-2xl p-2 pr-3 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60',
                      current && 'bg-secondary'
                    )}
                  >
                    <IconTile icon={definition.icon} size="sm" variant={current ? '3d' : 'flat'} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold leading-snug">{definition.label}</span>
                      <span
                        className={cn(
                          'mt-0.5 flex items-center gap-1 text-xs font-medium',
                          done ? 'text-status-valid' : 'text-muted-foreground'
                        )}
                      >
                        {done ? (
                          <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                        ) : (
                          <CircleDashed className="size-3.5" aria-hidden="true" />
                        )}
                        {done ? 'Completo' : 'Pendiente'}
                      </span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
