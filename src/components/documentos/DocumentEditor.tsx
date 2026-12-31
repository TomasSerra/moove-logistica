import { useState } from 'react'
import { VEHICLE_PHOTO_SLOTS } from '@/config/vehicles'
import { DOCUMENT_TYPES } from '@/config/constants'
import type { DocumentDefinition } from '@/config/documents'
import type { DocumentAutosave } from '@/hooks/useDocumentAutosave'
import { expirationToInput, getExpiration, isValidDateInput } from '@/lib/documents'
import { ExpirationField } from './ExpirationField'
import { FileSlotField } from './FileSlotField'
import { VehicleGallery } from './VehicleGallery'

const MAX_VEHICLE_IMAGES = 10

/** Files and due date of one document, in the panel. Everything saves on its own. */
export function DocumentEditor({ definition, autosave }: { definition: DocumentDefinition; autosave: DocumentAutosave }) {
  const { label, files, gallery, expirationPath } = definition
  const [draft, setDraft] = useState<string | null>(null)
  const [dateError, setDateError] = useState('')
  const savedDate = expirationToInput(getExpiration(definition, autosave.read))

  const commitDate = () => {
    if (draft === null || draft === savedDate) return
    if (draft && !isValidDateInput(draft)) {
      setDateError('Revisa el año de la fecha.')
      return
    }
    void autosave.saveDate(expirationPath!, draft)
  }

  if (gallery) {
    return (
      <div className="space-y-6">
        <div className="grid gap-5 sm:grid-cols-2">
          {VEHICLE_PHOTO_SLOTS.map((slot) => (
            <FileSlotField
              key={slot.path}
              slot={slot}
              document={label}
              url={autosave.read(slot.path) as string | undefined}
              state={autosave.stateOf(slot.path)}
              onSelect={(file) => void autosave.saveFile(slot, file)}
              onReject={(message) => autosave.fail(slot.path, message)}
              onLoad={() => autosave.loadFile(slot.path)}
            />
          ))}
        </div>
        <VehicleGallery
          urls={(autosave.read(gallery.path) as string[] | undefined) ?? []}
          maxFiles={MAX_VEHICLE_IMAGES}
          state={autosave.stateOf(gallery.path)}
          onAdd={(added) => void autosave.addImages(gallery.path, DOCUMENT_TYPES.VEHICLE, added, MAX_VEHICLE_IMAGES)}
          onRemove={(url) => void autosave.removeImage(gallery.path, url)}
          onReject={(message) => autosave.fail(gallery.path, message)}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className={files.length > 1 ? 'grid gap-5 sm:grid-cols-2' : undefined}>
        {files.map((slot) => (
          <FileSlotField
            key={slot.path}
            slot={slot}
            document={label}
            url={autosave.read(slot.path) as string | undefined}
            state={autosave.stateOf(slot.path)}
            onSelect={(file) => void autosave.saveFile(slot, file)}
            onReject={(message) => autosave.fail(slot.path, message)}
            onLoad={() => autosave.loadFile(slot.path)}
          />
        ))}
      </div>

      {expirationPath && (
        <ExpirationField
          value={draft ?? savedDate}
          savedValue={savedDate}
          state={autosave.stateOf(expirationPath)}
          error={dateError}
          onChange={(value) => {
            setDraft(value)
            setDateError('')
          }}
          onCommit={commitDate}
        />
      )}
    </div>
  )
}
