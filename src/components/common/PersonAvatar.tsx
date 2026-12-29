import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

interface PersonAvatarProps {
  person: { firstName: string; lastName: string; photoUrl?: string }
  className?: string
}

/** Decorative: the name is always written next to it. */
export function PersonAvatar({ person, className }: PersonAvatarProps) {
  return (
    <Avatar className={cn('size-11', className)} aria-hidden="true">
      {person.photoUrl && <AvatarImage src={person.photoUrl} alt="" className="object-cover" />}
      <AvatarFallback className="bg-secondary font-semibold text-foreground/75">
        {person.firstName[0]}
        {person.lastName[0]}
      </AvatarFallback>
    </Avatar>
  )
}
