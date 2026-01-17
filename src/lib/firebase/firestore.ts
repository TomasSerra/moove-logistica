import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  setDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  type DocumentData,
  type QueryConstraint,
} from 'firebase/firestore'
import { db } from '@/config/firebase'
import { COLLECTION_NAMES } from '@/config/constants'
import type { Transportista, TransportistaFormData } from '@/types/transportista'
import type { Configuration } from '@/types/configuracion'
import { v4 as uuidv4 } from 'uuid'
import { deleteAllTransportistaFiles } from './storage'

// Transportistas
export async function getTransportistas(
  onlyActive = false
): Promise<Transportista[]> {
  const constraints: QueryConstraint[] = [orderBy('firstName', 'asc')]

  if (onlyActive) {
    constraints.unshift(where('active', '==', true))
  }

  const q = query(collection(db, COLLECTION_NAMES.TRANSPORTISTAS), ...constraints)
  const snapshot = await getDocs(q)

  return snapshot.docs.map(
    (doc) => ({ id: doc.id, ...doc.data() }) as Transportista
  )
}

export async function getTransportistaById(
  id: string
): Promise<Transportista | null> {
  const docRef = doc(db, COLLECTION_NAMES.TRANSPORTISTAS, id)
  const docSnap = await getDoc(docRef)

  if (docSnap.exists()) {
    return { id: docSnap.id, ...docSnap.data() } as Transportista
  }

  return null
}

export async function getTransportistaByUniqueLink(
  uniqueLink: string
): Promise<Transportista | null> {
  const q = query(
    collection(db, COLLECTION_NAMES.TRANSPORTISTAS),
    where('uniqueLink', '==', uniqueLink),
    where('active', '==', true)
  )
  const snapshot = await getDocs(q)

  if (snapshot.empty) return null

  const doc = snapshot.docs[0]
  return { id: doc.id, ...doc.data() } as Transportista
}

export async function createTransportista(
  data: TransportistaFormData,
  userId: string
): Promise<string> {
  const transportistaData = {
    firstName: data.firstName,
    lastName: data.lastName,
    ...(data.phone && { phone: data.phone }),
    idDocument: {
      number: data.idNumber,
    },
    uniqueLink: uuidv4(),
    active: true,
    enabled: false,
    createdBy: userId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }

  const docRef = await addDoc(
    collection(db, COLLECTION_NAMES.TRANSPORTISTAS),
    transportistaData
  )

  return docRef.id
}

export async function updateTransportista(
  id: string,
  data: Partial<DocumentData>
): Promise<void> {
  const docRef = doc(db, COLLECTION_NAMES.TRANSPORTISTAS, id)
  await updateDoc(docRef, {
    ...data,
    updatedAt: serverTimestamp(),
  })
}

export async function deleteTransportista(id: string): Promise<void> {
  // Delete all files from storage first
  await deleteAllTransportistaFiles(id)

  // Then delete the document from Firestore
  const docRef = doc(db, COLLECTION_NAMES.TRANSPORTISTAS, id)
  await deleteDoc(docRef)
}

export async function toggleTransportistaActive(
  id: string,
  active: boolean
): Promise<void> {
  await updateTransportista(id, { active })
}

// Configuration
export async function getConfiguration(): Promise<Configuration | null> {
  const docRef = doc(db, COLLECTION_NAMES.CONFIGURATION, 'general')
  const docSnap = await getDoc(docRef)

  if (docSnap.exists()) {
    return docSnap.data() as Configuration
  }

  return null
}

export async function updateConfiguration(
  data: Partial<Configuration>
): Promise<void> {
  const docRef = doc(db, COLLECTION_NAMES.CONFIGURATION, 'general')
  await setDoc(docRef, data, { merge: true })
}
