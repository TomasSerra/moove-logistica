import { useState } from 'react'
import {
  BadgeCheck,
  CircleOff,
  Ellipsis,
  FileWarning,
  LoaderCircle,
  Power,
  Trash2,
  Undo2,
  type LucideIcon,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ROUTES } from '@/config/constants'
import {
  useDeleteTransportista,
  useToggleTransportistaActive,
  useUpdateTransportista,
} from '@/hooks/useTransportistas'
import { getExpiredDocuments, getMissingDocuments, getTransportistaStatus } from '@/lib/utils'
import type { Transportista } from '@/types/transportista'

type Action = 'enable' | 'disable' | 'activate' | 'deactivate' | 'delete'

interface ActionMeta {
  icon: LucideIcon
  label: string
  pending: string
  description: string
  success: string
  error: string
  destructive?: boolean
}

const ACTIONS: Record<Action, ActionMeta> = {
  enable: {
    icon: BadgeCheck,
    label: 'Habilitar',
    pending: 'Habilitando…',
    description: 'Va a figurar como habilitado para trabajar.',
    success: 'Transportista habilitado',
    error: 'No pudimos habilitarlo. Vuelve a intentarlo.',
  },
  disable: {
    icon: Undo2,
    label: 'Inhabilitar',
    pending: 'Inhabilitando…',
    description: 'Vuelve a figurar "Sin habilitar". Puedes habilitarlo de nuevo cuando quieras.',
    success: 'Transportista inhabilitado',
    error: 'No pudimos inhabilitarlo. Vuelve a intentarlo.',
  },
  activate: {
    icon: Power,
    label: 'Activar',
    pending: 'Activando…',
    description: 'Su link vuelve a funcionar y sus vencimientos se controlan otra vez.',
    success: 'Transportista activado',
    error: 'No pudimos activarlo. Vuelve a intentarlo.',
  },
  deactivate: {
    icon: CircleOff,
    label: 'Desactivar',
    pending: 'Desactivando…',
    description: 'Su link deja de funcionar y sale de los vencimientos. No se borra ningún dato.',
    success: 'Transportista desactivado',
    error: 'No pudimos desactivarlo. Vuelve a intentarlo.',
  },
  delete: {
    icon: Trash2,
    label: 'Eliminar',
    pending: 'Eliminando…',
    description: 'Se borran sus datos y todos sus documentos. No se puede deshacer.',
    success: 'Transportista eliminado',
    error: 'No pudimos eliminarlo. Vuelve a intentarlo.',
    destructive: true,
  },
}

export function TransportistaActionsMenu({ transportista }: { transportista: Transportista }) {
  const navigate = useNavigate()
  // The action outlives `open` so the dialog keeps its text while it closes.
  const [action, setAction] = useState<Action>('enable')
  const [open, setOpen] = useState(false)
  const update = useUpdateTransportista()
  const remove = useDeleteTransportista()
  const toggleActive = useToggleTransportistaActive()

  const { id, firstName, lastName, active } = transportista
  const status = getTransportistaStatus(transportista)
  const isPending = update.isPending || remove.isPending || toggleActive.isPending
  const meta = ACTIONS[action]

  const choose = (next: Action) => {
    setAction(next)
    setOpen(true)
  }

  const confirm = async () => {
    try {
      if (action === 'delete') await remove.mutateAsync(id)
      else if (action === 'enable' || action === 'disable')
        await update.mutateAsync({ id, data: { enabled: action === 'enable' } })
      else await toggleActive.mutateAsync({ id, active: action === 'activate' })

      toast.success(meta.success)
      setOpen(false)
      if (action === 'delete') navigate(ROUTES.ADMIN_TRANSPORTISTAS)
    } catch {
      toast.error(meta.error)
    }
  }

  const item = (key: Action) => {
    const { icon: Icon, label, destructive } = ACTIONS[key]
    return (
      <DropdownMenuItem
        onSelect={() => choose(key)}
        className={destructive ? 'text-status-expired focus:text-status-expired' : undefined}
      >
        <Icon />
        {label}
      </DropdownMenuItem>
    )
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={`Más acciones para ${firstName} ${lastName}`}>
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {status === 'activo' && item('enable')}
          {status === 'habilitado' && item('disable')}
          {item(active ? 'deactivate' : 'activate')}
          <DropdownMenuSeparator />
          {item('delete')}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={open} onOpenChange={(next) => !isPending && setOpen(next)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {meta.label} a {firstName} {lastName}
            </DialogTitle>
            <DialogDescription>{meta.description}</DialogDescription>
          </DialogHeader>
          {action === 'enable' && <EnableWarnings transportista={transportista} />}
          <DialogFooter>
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={isPending}>
              Cancelar
            </Button>
            <Button variant={meta.destructive ? 'destructive' : 'default'} onClick={() => void confirm()} disabled={isPending}>
              {isPending ? <LoaderCircle className="animate-spin" /> : <meta.icon />}
              {isPending ? meta.pending : meta.label}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function EnableWarnings({ transportista }: { transportista: Transportista }) {
  const groups = [
    { title: 'Vencidos', items: getExpiredDocuments(transportista) },
    { title: 'Faltan', items: getMissingDocuments(transportista) },
  ].filter(({ items }) => items.length > 0)

  if (groups.length === 0) return null

  return (
    <div className="space-y-3 rounded-2xl bg-status-warning/10 p-4 text-sm">
      <p className="flex items-center gap-2 font-semibold text-status-warning">
        <FileWarning className="size-5" aria-hidden="true" />
        Su documentación no está al día
      </p>
      {groups.map(({ title, items }) => (
        <p key={title}>
          <span className="font-semibold">
            {title} ({items.length}):
          </span>{' '}
          {items.slice(0, 5).join(', ')}
          {items.length > 5 && ` y ${items.length - 5} más`}
        </p>
      ))}
    </div>
  )
}
