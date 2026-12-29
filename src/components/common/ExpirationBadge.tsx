import { Badge } from '@/components/ui/badge'
import { EXPIRATION_STATUS } from '@/config/status'
import type { ExpirationStatus } from '@/lib/date-utils'

export function ExpirationBadge({ status, className }: { status: ExpirationStatus; className?: string }) {
  const { label, icon: Icon, badge } = EXPIRATION_STATUS[status]
  return (
    <Badge variant={badge} className={className}>
      <Icon aria-hidden="true" />
      {label}
    </Badge>
  )
}
