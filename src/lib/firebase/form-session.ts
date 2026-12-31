import { FirebaseError } from 'firebase/app'
import { inMemoryPersistence, initializeAuth, signInWithCustomToken } from 'firebase/auth'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { USE_EMULATORS, connect } from '@/config/firebase'
import type { Transportista } from '@/types/transportista'
import { getTransportistaById } from './firestore'

/**
 * The carrier's session, apart from the panel's: an admin who opens a form link stays
 * signed in to the panel. It lives in memory, so reloading asks for the ID number again.
 */
export const formConnection = connect('form', (app) => initializeAuth(app, { persistence: inMemoryPersistence }))

const functions = getFunctions(formConnection.app, 'southamerica-east1')
if (USE_EMULATORS) connectFunctionsEmulator(functions, '127.0.0.1', 5001)

const requestToken = httpsCallable<{ link: string; idNumber: string }, { token: string; carrierId: string; criticalDays?: number; warningDays?: number }>(
  functions,
  'openForm'
)

export type FormAccess =
  | { status: 'open'; transportista: Transportista; criticalDays?: number; warningDays?: number }
  | { status: 'mismatch' | 'locked' | 'broken-link' | 'failed' }

const REJECTIONS: Record<string, 'mismatch' | 'locked' | 'broken-link'> = {
  'functions/permission-denied': 'mismatch',
  'functions/resource-exhausted': 'locked',
  'functions/not-found': 'broken-link',
}

/** Has the server check the link and the ID number, and signs in as that carrier. */
export async function openForm(link: string, idNumber: string): Promise<FormAccess> {
  try {
    const { data } = await requestToken({ link, idNumber })
    await signInWithCustomToken(formConnection.auth, data.token)
    const transportista = await getTransportistaById(data.carrierId, formConnection)
    return transportista ? { status: 'open', transportista, criticalDays: data.criticalDays, warningDays: data.warningDays } : { status: 'broken-link' }
  } catch (error) {
    const rejection = error instanceof FirebaseError ? REJECTIONS[error.code] : undefined
    if (rejection) return { status: rejection }
    console.error('Error opening form:', error)
    return { status: 'failed' }
  }
}
