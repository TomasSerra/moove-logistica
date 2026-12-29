import { useId, type ReactNode } from 'react'
import { CalendarDays } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { isValidDateInput } from '@/lib/documents'
import type { SaveState } from '@/hooks/useDocumentAutosave'
import { SaveError, SavedLabel } from './FileSlotField'

interface ExpirationFieldProps {
  label?: string
  value: string
  /** Value already stored, to know when there is something left to save. */
  savedValue: string
  state: SaveState
  error?: string
  note?: ReactNode
  min?: string
  onChange: (value: string) => void
  onCommit: () => void
}

export function ExpirationField({
  label = 'Fecha de vencimiento',
  value,
  savedValue,
  state,
  error,
  note,
  min,
  onChange,
  onCommit,
}: ExpirationFieldProps) {
  const id = useId()
  const isSaved = isValidDateInput(value) && value === savedValue

  return (
    <div className="max-w-sm">
      <div className="mb-2 flex items-center justify-between gap-3">
        <Label htmlFor={id} className="flex items-center gap-2 font-semibold">
          <CalendarDays className="size-4 text-muted-foreground" aria-hidden="true" />
          {label}
        </Label>
        {(isSaved || state.status === 'saving') && (
          <span className="shrink-0">
            <SavedLabel state={state} />
          </span>
        )}
      </div>
      <Input
        id={id}
        type="date"
        value={value}
        min={min}
        max="2100-12-31"
        aria-invalid={!!error}
        aria-describedby={error || note ? `${id}-note` : undefined}
        onChange={(event) => onChange(event.target.value)}
        onBlur={(event) => {
          // A half-typed date reads as empty; committing it would clear the stored one.
          if (!event.target.validity.badInput) onCommit()
        }}
      />
      {(error || note) && (
        <p
          id={`${id}-note`}
          role={error ? 'alert' : undefined}
          className={error ? 'mt-2 text-sm font-medium text-status-expired' : 'mt-2 text-sm text-muted-foreground'}
        >
          {error || note}
        </p>
      )}
      <SaveError state={state} />
    </div>
  )
}
