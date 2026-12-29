/** Same limits when creating a carrier and when editing the number later. Empty is allowed. */
export function getPhoneError(phone: string): string | null {
  if (!phone) return null
  if (!/^\d+$/.test(phone)) return 'Escribe solo números, sin espacios ni guiones.'
  if (phone.length < 10) return 'Le faltan dígitos: tiene que tener al menos 10.'
  if (phone.length > 15) return 'Le sobran dígitos: puede tener hasta 15.'
  return null
}
