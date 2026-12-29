import { ROUTES } from '@/config/constants'
import type { Expiration } from '@/types/transportista'

/** Opens the carrier with that document already in view. */
export function expirationLink({ transportistaId, documentKey }: Expiration): string {
  return `${ROUTES.ADMIN_TRANSPORTISTAS}/${transportistaId}?doc=${documentKey}`
}
