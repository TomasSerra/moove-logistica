import { useRef, useState } from 'react'
import { arrayRemove, arrayUnion } from 'firebase/firestore'
import { MAX_FILE_SIZE } from '@/config/constants'
import { adminConnection } from '@/config/firebase'
import type { FileSlot } from '@/config/documents'
import { compressImage, compressImages } from '@/lib/compression'
import { inputToExpiration, readPath, withValues } from '@/lib/documents'
import { deleteFileByUrl, downloadFileByUrl, uploadFile, uploadMultipleFiles } from '@/lib/firebase/storage'
import type { DocumentType, Transportista } from '@/types/transportista'
import { useUpdateTransportista } from './useTransportistas'

export type SaveStatus = 'idle' | 'uploading' | 'saving' | 'saved' | 'error'

export interface SaveState {
  status: SaveStatus
  error?: string
  retry?: () => Promise<boolean>
}

const IDLE: SaveState = { status: 'idle' }
const TOO_BIG = 'El archivo supera los 10 MB. Prueba con uno más liviano.'

/**
 * Saves each file and date on its own as soon as it is ready. Every write targets a
 * single Firestore field path, so front, back and date never overwrite each other.
 * The carrier's form passes its own connection; the panel uses the default one.
 */
export function useDocumentAutosave(transportista: Transportista, connection = adminConnection) {
  const { mutateAsync } = useUpdateTransportista(connection)
  const [states, setStates] = useState<Record<string, SaveState>>({})
  // What this session saved, shown right away while the query refetches.
  const [saved, setSaved] = useState<Record<string, unknown>>({})
  const pendingDates = useRef(new Map<string, { value: string; promise: Promise<boolean> }>())

  const setState = (path: string, state: SaveState) =>
    setStates((current) => ({ ...current, [path]: state }))

  const read = (path: string): unknown => (path in saved ? saved[path] : readPath(transportista, path))

  /** `write` is what goes to Firestore when it is not the resulting value itself. */
  const persist = async (path: string, value: unknown, onSaved?: () => void, write = value): Promise<boolean> => {
    setState(path, { status: 'saving' })
    try {
      await mutateAsync({ id: transportista.id, data: { [path]: write } })
      setSaved((current) => ({ ...current, [path]: value }))
      setState(path, { status: 'saved' })
      onSaved?.()
      return true
    } catch (error) {
      console.error('Error saving document:', error)
      setState(path, {
        status: 'error',
        error: 'No pudimos guardarlo. Revisa tu conexión.',
        retry: () => persist(path, value, onSaved, write),
      })
      return false
    }
  }

  const fail = (path: string, error: string, retry?: () => Promise<boolean>) => {
    setState(path, { status: 'error', error, retry })
    return false
  }

  const saveFile = async (
    slot: FileSlot,
    file: File,
    onSaved?: (url: string) => void
  ): Promise<boolean> => {
    const { path, type } = slot
    const previousUrl = read(path) as string | undefined
    setState(path, { status: 'uploading' })
    try {
      const ready = await compressImage(file)
      if (ready.size > MAX_FILE_SIZE) return fail(path, TOO_BIG)

      const url = await uploadFile(transportista.id, type, ready, connection)
      // The old file goes away only once the new one is stored and referenced.
      return await persist(path, url, () => {
        if (previousUrl) void deleteFileByUrl(previousUrl, connection)
        onSaved?.(url)
      })
    } catch (error) {
      console.error('Error uploading document:', error)
      return fail(path, 'No pudimos subir el archivo. Revisa tu conexión.', () =>
        saveFile(slot, file, onSaved)
      )
    }
  }

  const addImages = async (
    path: string,
    type: DocumentType,
    files: File[],
    maxFiles: number
  ): Promise<boolean> => {
    const current = (read(path) as string[] | undefined) ?? []
    const batch = files.slice(0, maxFiles - current.length)
    if (batch.length === 0) return false

    setState(path, { status: 'uploading' })
    try {
      const ready = await compressImages(batch)
      if (ready.some((file) => file.size > MAX_FILE_SIZE)) return fail(path, TOO_BIG)

      const urls = await uploadMultipleFiles(transportista.id, type, ready, connection)
      // Only adds these: the list here may be missing photos someone else just uploaded.
      return await persist(path, [...current, ...urls], undefined, arrayUnion(...urls))
    } catch (error) {
      console.error('Error uploading images:', error)
      return fail(path, 'No pudimos subir las fotos. Revisa tu conexión.', () =>
        addImages(path, type, files, maxFiles)
      )
    }
  }

  const removeImage = (path: string, url: string): Promise<boolean> => {
    const current = (read(path) as string[] | undefined) ?? []
    return persist(
      path,
      current.filter((item) => item !== url),
      () => void deleteFileByUrl(url, connection),
      arrayRemove(url)
    )
  }

  /**
   * Blur and "Siguiente" can both ask for the same save, so an identical one is shared.
   * An empty value clears the stored date.
   */
  const saveDate = (path: string, value: string): Promise<boolean> => {
    const pending = pendingDates.current.get(path)
    if (pending?.value === value) return pending.promise

    const promise = persist(path, value ? inputToExpiration(value) : null).finally(() => {
      if (pendingDates.current.get(path)?.promise === promise) pendingDates.current.delete(path)
    })
    pendingDates.current.set(path, { value, promise })
    return promise
  }

  return {
    read,
    /** The record with everything saved so far. */
    current: withValues(transportista, saved),
    stateOf: (path: string): SaveState => states[path] ?? IDLE,
    /** True when this session replaced the value, as opposed to it being there before. */
    wasSaved: (path: string) => path in saved,
    fail,
    loadFile: (path: string) => downloadFileByUrl(read(path) as string),
    saveFile,
    addImages,
    removeImage,
    saveDate,
    saveValue: (path: string, value: string) => persist(path, value),
    isUploading: Object.values(states).some(({ status }) => status === 'uploading'),
    isBusy: Object.values(states).some(({ status }) => status === 'uploading' || status === 'saving'),
  }
}

export type DocumentAutosave = ReturnType<typeof useDocumentAutosave>
