import { pdf } from '@react-pdf/renderer'
import { DOCUMENTS } from '@/config/documents'
import { VEHICLE_PHOTOS } from '@/config/vehicles'
import type { Transportista } from '@/types/transportista'
import { TransportistaPDF, type Assets, type PdfAsset } from './carrier-pdf-layout'
import type { CarrierPdfGroup } from './carrier-pdf-options'
import { readPath } from './documents'
import { downloadFileByUrl } from './firebase/storage'

async function loadAsset(url: string): Promise<PdfAsset> {
  const file = await downloadFileByUrl(url)
  if (file.type === 'application/pdf') return { attachment: url }
  if (file.type === 'image/jpeg' || file.type === 'image/png') {
    const image = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    })
    return { image }
  }

  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas is unavailable')
    context.drawImage(bitmap, 0, 0)
    return { image: canvas.toDataURL('image/jpeg', 0.9) }
  } finally {
    bitmap.close()
  }
}

function buildAssetRequests(carrier: Transportista, groups: Set<CarrierPdfGroup>) {
  const paths: string[] = []
  if (groups.has('profilePhoto')) paths.push('photoUrl')
  if (groups.has('documents')) paths.push(...DOCUMENTS.filter(({ key }) => key !== 'photo').flatMap(({ files }) => files.map(({ path }) => path)))
  if (groups.has('vehiclePhotos')) paths.push(...VEHICLE_PHOTOS.map(({ key }) => `vehiclePhotos.${key}`))
  const requests: [string, string][] = paths.flatMap((path) => {
    const url = readPath(carrier, path)
    return typeof url === 'string' && url ? [[path, url]] : []
  })
  if (groups.has('vehiclePhotos')) requests.push(...(carrier.vehicleImages?.urls ?? []).map((url, index): [string, string] => [`legacy-${index}`, url]))
  return requests
}

export async function generateTransportistaPDF(carrier: Transportista, selection: CarrierPdfGroup[]): Promise<{ blob: Blob; failed: number }> {
  const groups = new Set(selection)
  const requests = buildAssetRequests(carrier, groups)
  const data = await Promise.allSettled(requests.map(async ([path, url]) => [path, await loadAsset(url)] as const))
  const assets: Assets = new Map()
  let failed = 0
  for (const item of data) {
    if (item.status === 'fulfilled') assets.set(...item.value)
    else failed++
  }
  return { blob: await pdf(<TransportistaPDF carrier={carrier} assets={assets} groups={groups} />).toBlob(), failed }
}

export function downloadPDF(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
