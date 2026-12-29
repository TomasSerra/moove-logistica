import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { DocumentDefinition } from '@/config/documents'
import type { DocumentAutosave } from '@/hooks/useDocumentAutosave'
import { DocumentEditor } from './DocumentEditor'

interface DocumentDialogProps {
  definition: DocumentDefinition | undefined
  autosave: DocumentAutosave
  onClose: () => void
}

export function DocumentDialog({ definition, autosave, onClose }: DocumentDialogProps) {
  return (
    <Dialog
      open={!!definition}
      onOpenChange={(open) => {
        if (open) return
        // The date saves when its field loses focus, which closing would skip.
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
        onClose()
      }}
    >
      {definition && (
        <DialogContent className="sm:max-w-2xl" onOpenAutoFocus={(event) => event.preventDefault()}>
          <DialogHeader>
            <DialogTitle>{definition.label}</DialogTitle>
            <DialogDescription>Los cambios se guardan solos.</DialogDescription>
          </DialogHeader>
          <DocumentEditor key={definition.key} definition={definition} autosave={autosave} />
        </DialogContent>
      )}
    </Dialog>
  )
}
