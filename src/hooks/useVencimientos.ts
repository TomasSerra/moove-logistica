import { useMemo } from 'react'
import { useTransportistas } from './useTransportistas'
import { useConfiguration } from './useConfiguracion'
import type { Expiration, Transportista } from '@/types/transportista'
import { DOCUMENTS } from '@/config/documents'
import { getDaysUntilExpiration, getExpirationStatus, timestampToDate } from '@/lib/date-utils'
import { getExpiration, readPath } from '@/lib/documents'

function extractExpirations(
  transportista: Transportista,
  warningDays: number,
  criticalDays: number
): Expiration[] {
  return DOCUMENTS.flatMap((definition) => {
    const expiration = getExpiration(definition, (path) => readPath(transportista, path))
    const expirationDate = timestampToDate(expiration)
    if (!expirationDate) return []

    return {
      transportistaId: transportista.id,
      transportistaName: `${transportista.firstName} ${transportista.lastName}`,
      documentKey: definition.key,
      documentType: definition.label,
      expirationDate,
      daysRemaining: getDaysUntilExpiration(expiration),
      status: getExpirationStatus(expiration, warningDays, criticalDays),
    }
  })
}

export function useExpirations() {
  const { data: transportistas, isLoading: loadingTransportistas, isError, refetch } = useTransportistas()
  const { data: config, isLoading: loadingConfig } = useConfiguration()

  const expirations = useMemo(() => {
    if (!transportistas) return []

    const warningDays = config?.warningDays ?? 30
    const criticalDays = config?.criticalDays ?? 7

    const allExpirations: Expiration[] = []

    transportistas.forEach((transportista) => {
      if (transportista.active) {
        allExpirations.push(
          ...extractExpirations(transportista, warningDays, criticalDays)
        )
      }
    })

    // Sort by days remaining (most urgent first)
    return allExpirations.sort((a, b) => a.daysRemaining - b.daysRemaining)
  }, [transportistas, config])

  const stats = useMemo(() => {
    const result = {
      expired: 0,
      critical: 0,
      warning: 0,
      valid: 0,
      total: expirations.length,
    }

    expirations.forEach((exp) => {
      switch (exp.status) {
        case 'expired':
          result.expired++
          break
        case 'critical':
          result.critical++
          break
        case 'warning':
          result.warning++
          break
        case 'valid':
          result.valid++
          break
      }
    })

    return result
  }, [expirations])

  return {
    expirations,
    stats,
    isLoading: loadingTransportistas || loadingConfig,
    isError,
    refetch,
  }
}
