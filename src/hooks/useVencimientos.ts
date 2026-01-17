import { useMemo } from 'react'
import { useTransportistas } from './useTransportistas'
import { useConfiguration } from './useConfiguracion'
import type { Expiration, Transportista } from '@/types/transportista'
import {
  getDaysUntilExpiration,
  getExpirationStatus,
  timestampToDate,
} from '@/lib/date-utils'
import { DOCUMENT_LABELS } from '@/config/constants'
import type { Timestamp } from 'firebase/firestore'

interface DocumentWithDate {
  expirationDate: Timestamp
}

function extractExpirations(
  transportista: Transportista,
  warningDays: number,
  criticalDays: number
): Expiration[] {
  const expirations: Expiration[] = []

  const documentsWithDate: Record<string, DocumentWithDate | undefined> = {
    driver_license: transportista.driverLicense,
    vehicle_inspection: transportista.vehicleInspection,
    insurance_policy: transportista.insurancePolicy,
    senasa: transportista.senasa,
    health_card: transportista.healthCard,
    municipal_permit: transportista.municipalPermit,
    disinfection_cert: transportista.disinfectionCert,
  }

  Object.entries(documentsWithDate).forEach(([type, doc]) => {
    if (doc?.expirationDate) {
      const dateObj = timestampToDate(doc.expirationDate)
      if (dateObj) {
        expirations.push({
          transportistaId: transportista.id,
          transportistaName: `${transportista.firstName} ${transportista.lastName}`,
          documentType: DOCUMENT_LABELS[type] || type,
          expirationDate: dateObj,
          daysRemaining: getDaysUntilExpiration(doc.expirationDate),
          status: getExpirationStatus(doc.expirationDate, warningDays, criticalDays),
        })
      }
    }
  })

  return expirations
}

export function useExpirations() {
  const { data: transportistas, isLoading: loadingTransportistas } = useTransportistas()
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
  }
}

export function useFilteredExpirations(
  filter: 'all' | 'expired' | 'critical' | 'warning' | 'valid' = 'all'
) {
  const { expirations, stats, isLoading } = useExpirations()

  const filteredExpirations = useMemo(() => {
    if (filter === 'all') return expirations
    return expirations.filter((exp) => exp.status === filter)
  }, [expirations, filter])

  return {
    expirations: filteredExpirations,
    stats,
    isLoading,
  }
}
