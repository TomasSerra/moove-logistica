import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { VEHICLE_BRANDS, VEHICLE_SIZES } from '@/config/vehicles'
import { normalizePlate } from '@/lib/carrier-form'
import type { CarrierAddress, CarrierVehicle } from '@/types/transportista'

const ADDRESS_FIELDS = [
  ['locality', 'Localidad', 100],
  ['street', 'Calle', 120],
  ['number', 'Número', 15],
  ['unit', 'Piso / departamento (opcional)', 40],
] as const

export function AddressFields({ value, onChange }: { value: CarrierAddress; onChange: (value: CarrierAddress) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {ADDRESS_FIELDS.map(([key, label, maxLength]) => (
        <div key={key} className="space-y-2">
          <Label htmlFor={key}>{label}</Label>
          <Input
            id={key}
            value={value[key]}
            maxLength={maxLength}
            required={key !== 'unit'}
            onChange={(event) => onChange({ ...value, [key]: event.target.value })}
          />
        </div>
      ))}
    </div>
  )
}

export type VehicleDraft = Omit<CarrierVehicle, 'size' | 'year'> & { size: CarrierVehicle['size'] | ''; year: string }

export function VehicleFields({ value, onChange }: { value: VehicleDraft; onChange: (value: VehicleDraft) => void }) {
  const [search, setSearch] = useState('')
  const [otherBrand, setOtherBrand] = useState(() => !!value.brand && !VEHICLE_BRANDS.includes(value.brand))
  const [brandOpen, setBrandOpen] = useState(false)
  const brandMatches = (brand: string) => brand.toLocaleLowerCase('es').normalize('NFD').replace(/\p{M}/gu, '')
  const brands = VEHICLE_BRANDS.filter((brand) => brandMatches(brand).includes(brandMatches(search.trim())))

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="vehicle-brand">Marca</Label>
        <Input
          id="vehicle-brand"
          placeholder="Buscar marca"
          type="search"
          value={brandOpen ? search : otherBrand ? 'Otra marca' : value.brand}
          onFocus={() => { setSearch(''); setBrandOpen(true) }}
          onChange={(event) => { setSearch(event.target.value); setBrandOpen(true) }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setBrandOpen(false)
            if (event.key === 'Enter' && brandOpen) {
              event.preventDefault()
              event.currentTarget.parentElement?.querySelector('button')?.focus()
            }
          }}
          onBlur={(event) => {
            if (!event.currentTarget.parentElement?.contains(event.relatedTarget)) setBrandOpen(false)
          }}
          aria-expanded={brandOpen}
          aria-controls={brandOpen ? 'vehicle-brand-options' : undefined}
        />
        {brandOpen && (
          <div
            id="vehicle-brand-options"
            role="group"
            aria-label="Marcas disponibles"
            className="max-h-48 overflow-y-auto rounded-xl border bg-card p-1"
            onBlur={(event) => {
              if (!event.currentTarget.parentElement?.contains(event.relatedTarget)) setBrandOpen(false)
            }}
          >
            {brands.map((brand) => (
              <button key={brand} type="button" className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-accent focus-visible:bg-accent" onClick={() => {
                setOtherBrand(false)
                onChange({ ...value, brand })
                setBrandOpen(false)
              }}>{brand}</button>
            ))}
            <button type="button" className="block w-full rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-accent focus-visible:bg-accent" onClick={() => {
              onChange({ ...value, brand: otherBrand ? value.brand : search.trim() })
              setOtherBrand(true)
              setBrandOpen(false)
            }}>Otra marca</button>
          </div>
        )}
        {otherBrand && (
          <>
            <Label htmlFor="other-brand">Escribe la marca</Label>
            <Input id="other-brand" value={value.brand} required maxLength={60} onChange={(event) => onChange({ ...value, brand: event.target.value })} />
          </>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="vehicle-model">Modelo</Label>
        <Input id="vehicle-model" value={value.model} required maxLength={60} onChange={(event) => onChange({ ...value, model: event.target.value })} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="vehicle-size">Tamaño</Label>
        <Select value={value.size} onValueChange={(size: CarrierVehicle['size']) => onChange({ ...value, size })}>
          <SelectTrigger id="vehicle-size"><SelectValue placeholder="Elegir tamaño" /></SelectTrigger>
          <SelectContent>
            {Object.entries(VEHICLE_SIZES).map(([size, label]) => <SelectItem key={size} value={size}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="vehicle-year">Año</Label>
        <Input id="vehicle-year" inputMode="numeric" value={value.year} maxLength={4} required onChange={(event) => onChange({ ...value, year: event.target.value.replace(/\D/g, '') })} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="vehicle-plate">Patente</Label>
        <Input id="vehicle-plate" placeholder="Ej.: AB123CD" value={value.plate} maxLength={12} required autoCapitalize="characters" onChange={(event) => onChange({ ...value, plate: normalizePlate(event.target.value) })} />
      </div>
    </div>
  )
}
