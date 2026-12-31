import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, Check, LoaderCircle } from 'lucide-react'
import { ExpirationField } from '@/components/documentos/ExpirationField'
import { FileSlotField } from '@/components/documentos/FileSlotField'
import { Button } from '@/components/ui/button'
import { MAX_FILE_SIZE } from '@/config/constants'
import type { DocumentDefinition } from '@/config/documents'
import { VEHICLE_PHOTO_SLOTS } from '@/config/vehicles'
import { useUpdateTransportista } from '@/hooks/useTransportistas'
import { getCarrierDocumentDateError, isAddressComplete } from '@/lib/carrier-form'
import { compressImage } from '@/lib/compression'
import { formatDate } from '@/lib/date-utils'
import { expirationToInput, getExpiration, inputToExpiration, readPath, withValues } from '@/lib/documents'
import { formConnection } from '@/lib/firebase/form-session'
import { deleteFileByUrl, uploadFile } from '@/lib/firebase/storage'
import type { CarrierAddress, Transportista } from '@/types/transportista'
import { AddressFields, VehicleFields, type VehicleDraft } from './CarrierFields'
import { FormShell } from './FormShell'

export type CarrierSection = 'address' | 'vehicle' | DocumentDefinition

interface Props {
  carrier: Transportista
  section: CarrierSection
  renewing: boolean
  onBack: () => void
  onSave: (carrier: Transportista) => void
}

interface SelectedFile {
  file: File
  preview: string
  uploaded?: string
}

export function CarrierSectionEditor({ carrier, section, renewing, onBack, onSave }: Props) {
  const document = typeof section === 'object' ? section : undefined
  const isAddress = section === 'address'
  const isVehicle = section === 'vehicle'
  const title = isAddress ? 'Domicilio' : isVehicle ? 'Vehículo' : document?.label
  const slots = isVehicle ? VEHICLE_PHOTO_SLOTS : document?.files ?? []
  const read = (path: string) => readPath(carrier, path)
  const previousExpiration = document ? getExpiration(document, read) : undefined
  const previousDate = expirationToInput(previousExpiration)
  const [date, setDate] = useState(renewing ? '' : previousDate)
  const [address, setAddress] = useState<CarrierAddress>(carrier.address ?? { locality: '', street: '', number: '', unit: '' })
  const [vehicle, setVehicle] = useState<VehicleDraft>(carrier.vehicle
    ? { ...carrier.vehicle, year: String(carrier.vehicle.year) }
    : { brand: '', model: '', size: '', year: '', plate: '' })
  const [files, setFiles] = useState<Record<string, SelectedFile>>({})
  const [fileErrors, setFileErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const saving = useRef(false)
  const selections = useRef<Record<string, SelectedFile>>({})
  const { mutateAsync } = useUpdateTransportista(formConnection)

  useEffect(() => () => {
    for (const { preview } of Object.values(selections.current)) URL.revokeObjectURL(preview)
  }, [])

  const selectFile = (path: string, file: File) => {
    const previous = selections.current[path]
    if (previous) {
      URL.revokeObjectURL(previous.preview)
      if (previous.uploaded) void deleteFileByUrl(previous.uploaded, formConnection)
    }
    setFileErrors((current) => ({ ...current, [path]: '' }))
    const updated = { ...selections.current, [path]: { file, preview: URL.createObjectURL(file) } }
    selections.current = updated
    setFiles(updated)
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (saving.current) return
    setError('')
    const patch: Record<string, unknown> = {}
    if (isAddress) {
      const cleaned = { locality: address.locality.trim(), street: address.street.trim(), number: address.number.trim(), unit: address.unit.trim() }
      if (!isAddressComplete(cleaned)) return setError('Completa localidad, calle y número.')
      patch.address = cleaned
    }
    if (isVehicle) {
      const year = Number(vehicle.year)
      if (!vehicle.brand.trim() || !vehicle.model.trim() || !vehicle.size) return setError('Completa marca, modelo y tamaño.')
      if (year < 1900 || year > new Date().getFullYear() + 1) return setError('Ingresa un año válido de cuatro cifras.')
      if (!/^[A-Z0-9]{2,10}$/.test(vehicle.plate)) return setError('Ingresa una patente con letras y números.')
      patch.vehicle = { ...vehicle, brand: vehicle.brand.trim(), model: vehicle.model.trim(), year }
    }
    const missing = slots.filter(({ path }) => !files[path] && (renewing || !read(path)))
    if (missing.length) return setError(`Agrega ${missing.map(({ label }) => label.toLowerCase()).join(', ')}.`)
    if (document?.expirationPath) {
      const dateError = getCarrierDocumentDateError(date, previousDate, renewing, slots.every(({ path }) => !!files[path]))
      if (dateError) return setError(dateError)
      if (date !== previousDate) patch[document.expirationPath] = inputToExpiration(date)
    }

    saving.current = true
    setBusy(true)
    try {
      for (const slot of slots) {
        const selected = selections.current[slot.path]
        if (!selected) continue
        if (!selected.uploaded) {
          const file = await compressImage(selected.file)
          if (file.size > MAX_FILE_SIZE) {
            setFileErrors((current) => ({ ...current, [slot.path]: 'El archivo supera los 10 MB.' }))
            setError('Reemplaza el archivo marcado y vuelve a guardar.')
            return
          }
          const extension = file.name.split('.').pop()
          selected.uploaded = await uploadFile(carrier.id, slot.type, file, formConnection, `${slot.type}_${crypto.randomUUID()}.${extension}`)
        }
        patch[slot.path] = selected.uploaded
      }
      if (Object.keys(patch).length) {
        await mutateAsync({ id: carrier.id, data: patch })
        for (const { path } of slots) {
          const previous = read(path)
          if (patch[path] && typeof previous === 'string' && previous !== patch[path]) void deleteFileByUrl(previous, formConnection)
        }
      }
      onSave(withValues(carrier, patch))
    } catch (reason) {
      console.error('Error saving form section:', reason)
      setError('No pudimos guardar. Revisa tu conexión y vuelve a intentarlo.')
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  const goBack = () => {
    for (const { uploaded } of Object.values(selections.current)) {
      if (uploaded) void deleteFileByUrl(uploaded, formConnection)
    }
    onBack()
  }

  return (
    <FormShell>
      <form onSubmit={(event) => void submit(event)} className="mx-auto w-full max-w-2xl px-4 pt-6 sm:px-6">
        <Button type="button" variant="ghost" className="-ml-3 mb-3" onClick={goBack} disabled={busy}><ArrowLeft /> Volver al resumen</Button>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mt-1 text-muted-foreground">
          {renewing ? 'Adjunta los archivos del documento nuevo e indica su vencimiento.' : isAddress ? 'Completa la dirección donde vives.' : isVehicle ? 'Completa los datos del vehículo y agrega una foto de cada parte.' : document?.hint}
        </p>
        {renewing && <p className="mt-1 text-sm text-muted-foreground">Vencimiento anterior: {formatDate(previousExpiration)}</p>}
        <fieldset disabled={busy} className="mt-6 space-y-6">
          {isAddress && <AddressFields value={address} onChange={setAddress} />}
          {isVehicle && <VehicleFields value={vehicle} onChange={setVehicle} />}
          {isVehicle && <h2 className="font-semibold">Fotos del vehículo</h2>}
          {slots.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {slots.map((slot) => (
                <FileSlotField
                  key={slot.path}
                  slot={slot}
                  document={title ?? slot.label}
                  url={files[slot.path]?.preview ?? (renewing ? undefined : read(slot.path) as string | undefined)}
                  previewIsImage={files[slot.path] ? files[slot.path].file.type.startsWith('image/') : undefined}
                  sourceSheet
                  disabled={busy}
                  state={fileErrors[slot.path] ? { status: 'error', error: fileErrors[slot.path] } : { status: 'idle' }}
                  onSelect={(file) => selectFile(slot.path, file)}
                  onReject={(message) => setFileErrors((current) => ({ ...current, [slot.path]: message }))}
                />
              ))}
            </div>
          )}
          {document?.expirationPath && (
            <ExpirationField
              label={renewing ? 'Nueva fecha de vencimiento' : undefined}
              value={date}
              savedValue={renewing ? '' : previousDate}
              min={renewing ? formatDate(new Date(), 'yyyy-MM-dd') : undefined}
              state={{ status: 'idle' }}
              onChange={setDate}
              onCommit={() => undefined}
            />
          )}
        </fieldset>
        <div className="bar-glass sticky bottom-0 z-20 -mx-4 mt-6 border-t border-border/60 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:-mx-6 sm:px-6">
          {error && <p role="alert" className="mb-2 text-sm font-medium text-status-expired">{error}</p>}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? 'Guardando…' : renewing ? 'Guardar renovación' : 'Guardar'}
            {busy ? <LoaderCircle className="animate-spin" /> : <Check />}
          </Button>
        </div>
      </form>
    </FormShell>
  )
}
