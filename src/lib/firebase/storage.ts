import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
  listAll,
} from 'firebase/storage'
import { adminConnection, storage } from '@/config/firebase'
import type { DocumentType } from '@/types/transportista'

// Helper to extract storage path from download URL
function getPathFromUrl(url: string): string | null {
  try {
    // Firebase Storage URLs contain the path encoded after /o/
    const match = url.match(/\/o\/(.+?)\?/)
    if (match) {
      return decodeURIComponent(match[1])
    }
    return null
  } catch {
    return null
  }
}

export async function uploadFile(
  transportistaId: string,
  documentType: DocumentType,
  file: File,
  connection = adminConnection,
  fileName?: string
): Promise<string> {
  const extension = file.name.split('.').pop()
  const name = fileName || `${documentType}_${Date.now()}.${extension}`
  const path = `transportistas/${transportistaId}/${name}`
  const storageRef = ref(connection.storage, path)

  await uploadBytes(storageRef, file)
  const downloadUrl = await getDownloadURL(storageRef)

  return downloadUrl
}

export async function uploadMultipleFiles(
  transportistaId: string,
  documentType: DocumentType,
  files: File[],
  connection = adminConnection
): Promise<string[]> {
  const uploadPromises = files.map((file, index) =>
    uploadFile(transportistaId, documentType, file, connection, `${documentType}_${index}_${Date.now()}`)
  )

  return Promise.all(uploadPromises)
}

/**
 * The browser only allows this when the bucket has CORS set up (see cors.json). The SDK's
 * getBlob would keep retrying for two minutes before saying so; this fails right away.
 */
export async function downloadFileByUrl(url: string): Promise<File> {
  // The copy cached by an <img> has no CORS headers, so it cannot be reused here.
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) throw new Error(`Download failed: ${response.status}`)
  const blob = await response.blob()
  return new File([blob], 'foto', { type: blob.type })
}

export async function deleteFileByUrl(url: string, connection = adminConnection): Promise<void> {
  try {
    const path = getPathFromUrl(url)
    if (path) {
      const storageRef = ref(connection.storage, path)
      await deleteObject(storageRef)
    }
  } catch (error) {
    // Ignore errors if file doesn't exist
    console.error('Error deleting file:', error)
  }
}

export async function deleteAllTransportistaFiles(transportistaId: string): Promise<void> {
  try {
    const folderRef = ref(storage, `transportistas/${transportistaId}`)
    const filesList = await listAll(folderRef)

    // Delete all files in the folder
    const deletePromises = filesList.items.map((fileRef) =>
      deleteObject(fileRef).catch((err) => console.error('Error deleting file:', err))
    )

    await Promise.all(deletePromises)
  } catch (error) {
    console.error('Error deleting transportista files:', error)
  }
}

export function getStoragePath(
  transportistaId: string,
  documentType: DocumentType
): string {
  return `transportistas/${transportistaId}/${documentType}`
}
