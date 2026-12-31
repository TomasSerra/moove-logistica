import type { FileSlot } from './documents'
import type { CarrierVehicle, CarrierVehiclePhotos } from '@/types/transportista'

export const VEHICLE_SIZES: Record<CarrierVehicle['size'], string> = {
  grande: 'Grande',
  chica: 'Chica',
  auto: 'Auto',
}

export const VEHICLE_BRANDS = [
  'Acura', 'Agrale', 'Alfa Romeo', 'Aston Martin', 'Audi', 'BAIC', 'BMW', 'BYD', 'Bentley', 'Brilliance',
  'Buick', 'Cadillac', 'Changan', 'Chery', 'Chevrolet', 'Chrysler', 'Citroën', 'Cupra', 'DFSK', 'DS',
  'Dacia', 'Daewoo', 'Daihatsu', 'Datsun', 'Deepal', 'Dodge', 'Dongfeng', 'FAW', 'Ferrari', 'Fiat',
  'Ford', 'Foton', 'GAC', 'GMC', 'Geely', 'Genesis', 'Great Wall', 'Haval', 'Honda', 'Hummer',
  'Hyundai', 'INEOS', 'Infiniti', 'Isuzu', 'Iveco', 'JAC', 'JMC', 'Jaecoo', 'Jaguar', 'Jeep', 'Jetour',
  'KGM', 'Kia', 'Lada', 'Lamborghini', 'Lancia', 'Land Rover', 'Leapmotor', 'Lexus', 'Lifan', 'Lincoln',
  'Lotus', 'MG', 'MINI', 'Mahindra', 'Maserati', 'Maxus', 'Mazda', 'McLaren', 'Mercedes-Benz',
  'Mitsubishi', 'Nissan', 'Omoda', 'Opel', 'Peugeot', 'Polestar', 'Porsche', 'RAM', 'Renault', 'Rolls-Royce',
  'Rover', 'SEAT', 'Saab', 'Scion', 'Seres', 'Shineray', 'Škoda', 'Smart', 'Soueast', 'SsangYong',
  'Subaru', 'Suzuki', 'Tata', 'Tesla', 'Toyota', 'UAZ', 'Volkswagen', 'Volvo', 'Wuling', 'XPeng', 'Zotye',
].sort((a, b) => a.localeCompare(b, 'es'))

export const VEHICLE_PHOTOS = [
  { key: 'front', label: 'Frente' },
  { key: 'side', label: 'Lateral' },
  { key: 'rear', label: 'Trasera' },
  { key: 'cargo', label: 'Caja / baúl' },
] as const satisfies { key: keyof CarrierVehiclePhotos; label: string }[]

export const VEHICLE_PHOTO_SLOTS: FileSlot[] = VEHICLE_PHOTOS.map(({ key, label }) => ({
  type: 'vehicle',
  path: `vehiclePhotos.${key}`,
  label,
  frames: ['vehicle'],
  imageOnly: true,
}))
