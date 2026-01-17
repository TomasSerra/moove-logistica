import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MoreVertical, UserCheck, UserX, Trash2, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  useUpdateTransportista,
  useDeleteTransportista,
  useToggleTransportistaActive,
} from '@/hooks/useTransportistas'
import {
  getTransportistaStatus,
  getMissingDocuments,
  getExpiredDocuments,
} from '@/lib/utils'
import { ROUTES } from '@/config/constants'
import type { Transportista } from '@/types/transportista'

interface TransportistaActionsMenuProps {
  transportista: Transportista
  onActionComplete?: () => void
}

type DialogType = 'enable' | 'disable' | 'deactivate' | 'activate' | 'delete' | null

export function TransportistaActionsMenu({
  transportista,
  onActionComplete,
}: TransportistaActionsMenuProps) {
  const navigate = useNavigate()
  const [dialogType, setDialogType] = useState<DialogType>(null)
  const updateTransportista = useUpdateTransportista()
  const deleteTransportista = useDeleteTransportista()
  const toggleActive = useToggleTransportistaActive()

  const status = getTransportistaStatus(transportista)
  const missingDocs = getMissingDocuments(transportista)
  const expiredDocs = getExpiredDocuments(transportista)
  const hasWarnings = missingDocs.length > 0 || expiredDocs.length > 0

  const handleEnable = async () => {
    try {
      await updateTransportista.mutateAsync({
        id: transportista.id,
        data: { enabled: true },
      })
      toast.success('Transportista habilitado')
      setDialogType(null)
      onActionComplete?.()
    } catch {
      toast.error('Error al habilitar el transportista')
    }
  }

  const handleDisable = async () => {
    try {
      await updateTransportista.mutateAsync({
        id: transportista.id,
        data: { enabled: false },
      })
      toast.success('Transportista inhabilitado')
      setDialogType(null)
      onActionComplete?.()
    } catch {
      toast.error('Error al inhabilitar el transportista')
    }
  }

  const handleToggleActive = async () => {
    try {
      await toggleActive.mutateAsync({
        id: transportista.id,
        active: !transportista.active,
      })
      toast.success(transportista.active ? 'Transportista desactivado' : 'Transportista activado')
      setDialogType(null)
      onActionComplete?.()
    } catch {
      toast.error('Error al cambiar el estado')
    }
  }

  const handleDelete = async () => {
    try {
      await deleteTransportista.mutateAsync(transportista.id)
      toast.success('Transportista eliminado')
      setDialogType(null)
      navigate(ROUTES.ADMIN_TRANSPORTISTAS)
    } catch {
      toast.error('Error al eliminar el transportista')
    }
  }

  const isLoading =
    updateTransportista.isPending ||
    deleteTransportista.isPending ||
    toggleActive.isPending

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon">
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {/* Enable/Disable option based on current status */}
          {status === 'activo' && (
            <DropdownMenuItem onClick={() => setDialogType('enable')}>
              <UserCheck className="mr-2 h-4 w-4" />
              Habilitar
            </DropdownMenuItem>
          )}
          {status === 'habilitado' && (
            <DropdownMenuItem onClick={() => setDialogType('disable')}>
              <UserX className="mr-2 h-4 w-4" />
              Inhabilitar
            </DropdownMenuItem>
          )}

          {/* Activate/Deactivate option */}
          {transportista.active ? (
            <DropdownMenuItem onClick={() => setDialogType('deactivate')}>
              <UserX className="mr-2 h-4 w-4" />
              Desactivar
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => setDialogType('activate')}>
              <UserCheck className="mr-2 h-4 w-4" />
              Activar
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />

          <DropdownMenuItem
            onClick={() => setDialogType('delete')}
            className="text-destructive focus:text-destructive"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Eliminar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Enable Dialog */}
      <Dialog open={dialogType === 'enable'} onOpenChange={() => setDialogType(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Habilitar Transportista</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas habilitar a {transportista.firstName}{' '}
              {transportista.lastName}?
            </DialogDescription>
          </DialogHeader>

          {hasWarnings && (
            <div className="rounded-lg border border-yellow-500/50 bg-yellow-500/10 p-4 space-y-3">
              <div className="flex items-center gap-2 text-yellow-500">
                <AlertTriangle className="h-5 w-5" />
                <span className="font-medium">Advertencia</span>
              </div>

              {missingDocs.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-yellow-500 mb-1">
                    Documentos faltantes ({missingDocs.length}):
                  </p>
                  <ul className="text-sm text-muted-foreground list-disc list-inside">
                    {missingDocs.slice(0, 5).map((doc) => (
                      <li key={doc}>{doc}</li>
                    ))}
                    {missingDocs.length > 5 && (
                      <li>...y {missingDocs.length - 5} más</li>
                    )}
                  </ul>
                </div>
              )}

              {expiredDocs.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-red-500 mb-1">
                    Documentos vencidos ({expiredDocs.length}):
                  </p>
                  <ul className="text-sm text-muted-foreground list-disc list-inside">
                    {expiredDocs.map((doc) => (
                      <li key={doc}>{doc}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogType(null)} disabled={isLoading}>
              Cancelar
            </Button>
            <Button onClick={handleEnable} disabled={isLoading}>
              {isLoading ? 'Habilitando...' : 'Habilitar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Disable Dialog */}
      <Dialog open={dialogType === 'disable'} onOpenChange={() => setDialogType(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Inhabilitar Transportista</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas inhabilitar a {transportista.firstName}{' '}
              {transportista.lastName}? El transportista pasará a estado "Activo".
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogType(null)} disabled={isLoading}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDisable} disabled={isLoading}>
              {isLoading ? 'Inhabilitando...' : 'Inhabilitar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deactivate Dialog */}
      <Dialog open={dialogType === 'deactivate'} onOpenChange={() => setDialogType(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Desactivar Transportista</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas desactivar a {transportista.firstName}{' '}
              {transportista.lastName}? El transportista no podrá acceder al sistema.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogType(null)} disabled={isLoading}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleToggleActive} disabled={isLoading}>
              {isLoading ? 'Desactivando...' : 'Desactivar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Activate Dialog */}
      <Dialog open={dialogType === 'activate'} onOpenChange={() => setDialogType(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Activar Transportista</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas activar a {transportista.firstName}{' '}
              {transportista.lastName}?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogType(null)} disabled={isLoading}>
              Cancelar
            </Button>
            <Button onClick={handleToggleActive} disabled={isLoading}>
              {isLoading ? 'Activando...' : 'Activar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={dialogType === 'delete'} onOpenChange={() => setDialogType(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar Transportista</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas eliminar a {transportista.firstName}{' '}
              {transportista.lastName}? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogType(null)} disabled={isLoading}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isLoading}>
              {isLoading ? 'Eliminando...' : 'Eliminar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
