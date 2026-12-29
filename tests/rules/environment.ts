import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { Timestamp, doc, setDoc } from 'firebase/firestore'

export const PROJECT_ID = 'demo-moove'

export function startEnvironment(): Promise<RulesTestEnvironment> {
  return initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { host: '127.0.0.1', port: 8180, rules: readFileSync('firestore.rules', 'utf8') },
    storage: { host: '127.0.0.1', port: 9199, rules: readFileSync('storage.rules', 'utf8') },
  })
}

export const fileUrl = (id: string, name = 'nuevo.jpg') =>
  `https://firebasestorage.googleapis.com/v0/b/moove.firebasestorage.app/o/transportistas%2F${id}%2F${name}?alt=media&token=abc`

export function carrierData(id: string, fields: Record<string, unknown> = {}) {
  return {
    firstName: 'Juan',
    lastName: 'Pérez',
    phone: '1155556666',
    idDocument: { number: '28.456.123', frontUrl: fileUrl(id, 'viejo.jpg') },
    driverLicense: { url: fileUrl(id, 'viejo.jpg'), expirationDate: Timestamp.fromDate(new Date('2025-01-10')) },
    uniqueLink: `link-${id}`,
    active: true,
    enabled: false,
    createdBy: 'admin',
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    ...fields,
  }
}

/** Two active carriers, an inactive one, and an admin with and without access. */
export async function seed(env: RulesTestEnvironment): Promise<void> {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    await Promise.all([
      setDoc(doc(db, 'transportistas/t1'), carrierData('t1')),
      setDoc(doc(db, 'transportistas/t2'), carrierData('t2')),
      setDoc(doc(db, 'transportistas/t3'), carrierData('t3', { active: false })),
      setDoc(doc(db, 'users/admin'), { name: 'Ana', active: true }),
      setDoc(doc(db, 'users/exadmin'), { name: 'Luis', active: false }),
      setDoc(doc(db, 'configuration/general'), { warningDays: 30, criticalDays: 7 }),
      setDoc(doc(db, 'formAttempts/t2'), { failed: 1 }),
    ])
  })
}
