/** Digits only: it is what the server compares when a carrier opens their form. */
export function getIdNumberError(idNumber: string): string | null {
  if (!/^\d+$/.test(idNumber)) return 'Escribe el DNI, solo con números.'
  if (idNumber.length < 7) return 'Le faltan números: tiene que tener al menos 7.'
  if (idNumber.length > 10) return 'Le sobran números: puede tener hasta 10.'
  return null
}
