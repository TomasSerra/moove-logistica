import { initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore'
import { connectStorageEmulator, getStorage, type FirebaseStorage } from 'firebase/storage'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

/** Local emulators instead of the real project: `VITE_FIREBASE_EMULATORS=true npm run dev`. */
export const USE_EMULATORS = import.meta.env.DEV && import.meta.env.VITE_FIREBASE_EMULATORS === 'true'

/** Where a read or write goes, and on behalf of which session. */
export interface FirebaseConnection {
  app: FirebaseApp
  auth: Auth
  db: Firestore
  storage: FirebaseStorage
}

export function connect(name?: string, createAuth: (app: FirebaseApp) => Auth = getAuth): FirebaseConnection {
  const app = initializeApp(firebaseConfig, name)
  const connection = {
    app,
    auth: createAuth(app),
    db: getFirestore(app),
    storage: getStorage(app),
  }
  if (USE_EMULATORS) {
    connectAuthEmulator(connection.auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(connection.db, '127.0.0.1', 8180)
    connectStorageEmulator(connection.storage, '127.0.0.1', 9199)
  }
  return connection
}

/** The panel's session, which stays open between visits. */
export const adminConnection = connect()

export const { auth, db, storage } = adminConnection
export default adminConnection.app
