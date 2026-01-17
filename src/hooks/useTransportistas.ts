import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getTransportistas,
  getTransportistaById,
  getTransportistaByUniqueLink,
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
  transportistaByLink: (link: string) => ['transportista', 'link', link] as const,
}

export function useTransportistas(onlyActive = false) {
  return useQuery({
    queryKey: [...QUERY_KEYS.transportistas, { onlyActive }],
    queryFn: () => getTransportistas(onlyActive),
  })
}

export function useTransportista(id: string | undefined) {
  return useQuery({
    queryKey: QUERY_KEYS.transportista(id || ''),
    queryFn: () => getTransportistaById(id!),
    enabled: !!id,
  })
}

export function useTransportistaByUniqueLink(uniqueLink: string | undefined) {
  return useQuery({
    queryKey: QUERY_KEYS.transportistaByLink(uniqueLink || ''),
    queryFn: () => getTransportistaByUniqueLink(uniqueLink!),
    enabled: !!uniqueLink,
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

export function useUpdateTransportista() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<DocumentData> }) =>
      updateTransportista(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transportistas })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transportista(id) })
      // Also invalidate transportistaByLink queries (used by public form)
      queryClient.invalidateQueries({
        predicate: (query) =>
          query.queryKey[0] === 'transportista' && query.queryKey[1] === 'link',
      })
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
