import { useId, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'

interface Props<Key extends string> {
  title: string
  description: string
  options: readonly { key: Key; label: string; selected: boolean }[]
  busy?: boolean
  action: ReactNode
  secondaryAction?: { label: string; onClick: (selected: Key[]) => void }
  onClose: () => void
  onConfirm: (selected: Key[]) => void
}

export function CarrierSelectionDialog<Key extends string>({
  title, description, options, busy = false, action, secondaryAction, onClose, onConfirm,
}: Props<Key>) {
  const id = useId()
  const [selected, setSelected] = useState(() => options.filter((option) => option.selected).map(({ key }) => key))

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="divide-y divide-border rounded-xl border">
          {options.map(({ key, label }) => (
            <Label key={key} htmlFor={`${id}-${key}`} className="flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2 font-medium">
              <Checkbox
                id={`${id}-${key}`}
                checked={selected.includes(key)}
                disabled={busy}
                onCheckedChange={(checked) => setSelected((current) => checked === true ? [...current, key] : current.filter((group) => group !== key))}
              />
              {label}
            </Label>
          ))}
        </div>
        <DialogFooter>
          <Button type="button" variant="secondary" disabled={busy} onClick={onClose}>Cancelar</Button>
          {secondaryAction && (
            <Button type="button" variant="outline" disabled={busy} onClick={() => secondaryAction.onClick(selected)}>
              {secondaryAction.label}
            </Button>
          )}
          <Button type="button" disabled={busy} onClick={() => onConfirm(selected)}>
            {action}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
