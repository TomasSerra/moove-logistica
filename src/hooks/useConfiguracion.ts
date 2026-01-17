import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getConfiguration, updateConfiguration } from '@/lib/firebase/firestore'
import type { Configuration } from '@/types/configuracion'
import { DEFAULT_CONFIG } from '@/config/constants'

const QUERY_KEY = ['configuration']

export function useConfiguration() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const config = await getConfiguration()
      return config || DEFAULT_CONFIG
    },
  })
}

export function useUpdateConfiguration() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Partial<Configuration>) => updateConfiguration(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY })
    },
  })
}
