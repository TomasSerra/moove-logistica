import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  type User as FirebaseUser,
} from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from '@/config/firebase'
import { COLLECTION_NAMES } from '@/config/constants'
import type { User } from '@/types/configuracion'

export async function signIn(email: string, password: string): Promise<FirebaseUser> {
  const userCredential = await signInWithEmailAndPassword(auth, email, password)
  return userCredential.user
}

export async function signOut(): Promise<void> {
  await firebaseSignOut(auth)
}

export function subscribeToAuthChanges(
  callback: (user: FirebaseUser | null) => void
): () => void {
  return onAuthStateChanged(auth, callback)
}

export async function getUserData(uid: string): Promise<User | null> {
  const docRef = doc(db, COLLECTION_NAMES.USERS, uid)
  const docSnap = await getDoc(docRef)

  if (docSnap.exists()) {
    return { uid, ...docSnap.data() } as User
  }

  return null
}

export async function isUserAdmin(uid: string): Promise<boolean> {
  const userData = await getUserData(uid)
  return userData?.active === true
}
