import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminConnection } from '@/config/firebase'
import {
  getTransportistas,
  getTransportistaById,
  createTransportista,
  updateTransportista,
  deleteTransportista,
  toggleTransportistaActive,
} from '@/lib/firebase/firestore'
import type { TransportistaFormData } from '@/types/transportista'
import type { DocumentData } from 'firebase/firestore'

const QUERY_KEYS = {
  transportistas: ['transportistas'] as const,
  transportista: (id: string) => ['transportista', id] as const,
}

export function useTransportistas() {
  return useQuery({
    queryKey: QUERY_KEYS.transportistas,
    queryFn: getTransportistas,
  })
}

export function useTransportista(id: string | undefined) {
  return useQuery({
    queryKey: QUERY_KEYS.transportista(id || ''),
    queryFn: () => getTransportistaById(id!),
    enabled: !!id,
  })
}

export function useCreateTransportista() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ data, userId }: { data: TransportistaFormData; userId: string }) =>
      createTransportista(data, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transportistas })
    },
  })
}

export function useUpdateTransportista(connection = adminConnection) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<DocumentData> }) =>
      updateTransportista(id, data, connection),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transportistas })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transportista(id) })
    },
  })
}

export function useDeleteTransportista() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteTransportista(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transportistas })
    },
  })
}

export function useToggleTransportistaActive() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      toggleTransportistaActive(id, active),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transportistas })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transportista(id) })
    },
  })
}
