import { assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import {
  Timestamp,
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { DOCUMENTS } from '@/config/documents'
import { carrierData, fileUrl, seed, startEnvironment } from './environment'

let env: RulesTestEnvironment

beforeAll(async () => {
  env = await startEnvironment()
})
beforeEach(() => seed(env))
afterAll(() => env.cleanup())

// The rules library hands out the compat type; the modular functions accept the same object.
const anonymous = () => env.unauthenticatedContext().firestore() as unknown as Firestore
const user = (uid: string) => env.authenticatedContext(uid).firestore() as unknown as Firestore
const carrier = (id: string, formLink = `link-${id}`) =>
  env.authenticatedContext(`carrier_${id}`, { carrierId: id, formLink }).firestore() as unknown as Firestore

/** Same shape the app sends: one field path and the server time. */
const save = (db: Firestore, id: string, data: Record<string, unknown>) =>
  updateDoc(doc(db, 'transportistas', id), { ...data, updatedAt: serverTimestamp() })

const asOwner = (work: (db: Firestore) => Promise<unknown>) =>
  env.withSecurityRulesDisabled(async (context) => {
    await work(context.firestore() as unknown as Firestore)
  })

describe.each([
  ['without a session', anonymous],
  ['with an account that is not an admin', () => user('someone')],
  ['with a deactivated admin', () => user('exadmin')],
])('%s', (_, connect) => {
  it('reads nothing', async () => {
    const db = connect()
    await assertFails(getDoc(doc(db, 'transportistas/t1')))
    await assertFails(getDocs(collection(db, 'transportistas')))
    await assertFails(getDocs(query(collection(db, 'transportistas'), where('active', '==', true))))
    await assertFails(getDocs(query(collection(db, 'transportistas'), where('uniqueLink', '==', 'link-t1'))))
    await assertFails(getDoc(doc(db, 'configuration/general')))
    await assertFails(getDoc(doc(db, 'users/admin')))
    await assertFails(getDoc(doc(db, 'formAttempts/t2')))
  })

  it('writes nothing', async () => {
    const db = connect()
    await assertFails(save(db, 't1', { photoUrl: fileUrl('t1') }))
    await assertFails(addDoc(collection(db, 'transportistas'), carrierData('t9')))
    await assertFails(deleteDoc(doc(db, 'transportistas/t1')))
    await assertFails(setDoc(doc(db, 'configuration/general'), { warningDays: 1 }))
    await assertFails(setDoc(doc(db, 'users/someone'), { active: true }))
  })
})

describe('a carrier in their form', () => {
  it('reads their own record', async () => {
    const snapshot = await assertSucceeds(getDoc(doc(carrier('t1'), 'transportistas/t1')))
    expect(snapshot.get('firstName')).toBe('Juan')
  })

  it.each(DOCUMENTS.map((definition) => [definition.label, definition] as const))(
    'saves every field of "%s", one by one',
    async (_, { files, expirationPath, gallery }) => {
      const db = carrier('t1')
      for (const { path } of files) await assertSucceeds(save(db, 't1', { [path]: fileUrl('t1') }))
      if (expirationPath) {
        await assertSucceeds(save(db, 't1', { [expirationPath]: Timestamp.fromDate(new Date('2027-05-10')) }))
        await assertSucceeds(save(db, 't1', { [expirationPath]: null }))
      }
      if (gallery) {
        const urls = Array.from({ length: gallery.maxFiles }, (_, index) => fileUrl('t1', `${index}.jpg`))
        await assertSucceeds(save(db, 't1', { [gallery.path]: urls }))
        await assertSucceeds(save(db, 't1', { [gallery.path]: [] }))
      }
    }
  )

  it('saves many documents in one write', async () => {
    const data = Object.fromEntries(DOCUMENTS.flatMap(({ files }) => files.map(({ path }) => [path, fileUrl('t1')])))
    await assertSucceeds(save(carrier('t1'), 't1', data))
  })

  it('saves the new address and vehicle with four labeled photos', async () => {
    const db = carrier('t1')
    const vehicle = { brand: 'Ford', model: 'Transit', size: 'grande', year: 2024, plate: 'AB123CD' }
    const address = { locality: 'Córdoba', street: 'San Martín', number: '123', unit: '' }
    await assertSucceeds(save(db, 't1', { address, vehicle }))
    await assertSucceeds(save(db, 't1', {
      'vehiclePhotos.front': fileUrl('t1', 'front.jpg'),
      'vehiclePhotos.side': fileUrl('t1', 'side.jpg'),
      'vehiclePhotos.rear': fileUrl('t1', 'rear.jpg'),
      'vehiclePhotos.cargo': fileUrl('t1', 'cargo.jpg'),
    }))
    await assertSucceeds(save(db, 't1', { 'vehiclePhotos.side': fileUrl('t1', 'replacement.jpg') }))
    await assertFails(save(db, 't1', { 'vehiclePhotos.cargo': fileUrl('t2') }))
    await assertFails(save(db, 't1', { 'vehiclePhotos.extra': fileUrl('t1') }))
    await assertFails(save(db, 't1', { vehicle: { ...vehicle, year: 9999 } }))
    await assertFails(save(db, 't1', { vehicle: { ...vehicle, size: 'otro' } }))
    await assertFails(save(db, 't1', { address: { ...address, locality: ' ' } }))
    await assertFails(save(db, 't1', { address: { ...address, verified: true } }))
  })

  it('adds and removes photos without touching the ones it does not know about', async () => {
    const [mine, theirs] = [fileUrl('t1', 'mine.jpg'), fileUrl('t1', 'theirs.jpg')]
    const db = carrier('t1')
    await assertSucceeds(save(db, 't1', { 'vehicleImages.urls': arrayUnion(mine) }))
    await assertSucceeds(save(user('admin'), 't1', { 'vehicleImages.urls': arrayUnion(theirs) }))
    await assertSucceeds(save(db, 't1', { 'vehicleImages.urls': arrayRemove(mine) }))
    expect((await getDoc(doc(db, 'transportistas/t1'))).get('vehicleImages.urls')).toEqual([theirs])
  })

  it('keeps working next to a file stored with an older kind of URL', async () => {
    await asOwner((db) => updateDoc(doc(db, 'transportistas/t1'), { 'driverLicense.url': 'https://old.example/a.jpg' }))
    await assertSucceeds(save(carrier('t1'), 't1', { 'driverLicense.backUrl': fileUrl('t1') }))
  })

  it.each([
    ['name', { firstName: 'Otro' }],
    ['phone', { phone: '1100000000' }],
    ['ID number', { 'idDocument.number': '11111111' }],
    ['approval', { enabled: true }],
    ['active state', { active: false }],
    ['link', { uniqueLink: 'mine' }],
    ['author', { createdBy: 'me' }],
    ['new fields', { notes: 'hola' }],
    ['new fields inside a document', { 'senasa.approved': true }],
    ['the whole ID document', { idDocument: { frontUrl: fileUrl('t1') } }],
  ])('cannot change: %s', async (_, data) => {
    await assertFails(save(carrier('t1'), 't1', data))
  })

  it.each([
    ['another site', { photoUrl: 'https://example.com/a.jpg' }],
    ["another carrier's file", { 'senasa.url': fileUrl('t2') }],
    ['another local address', { photoUrl: fileUrl('t1').replace('https://firebasestorage.googleapis.com', 'http://127.0.0.1:3000') }],
    ['a script', { 'idDocument.frontUrl': 'javascript:alert(1)' }],
    ['something that is not text', { 'senasa.url': 5 }],
    ['a foreign photo in the gallery', { 'vehicleImages.urls': [fileUrl('t1'), 'https://example.com/a.jpg'] }],
    ['too many photos', { 'vehicleImages.urls': Array.from({ length: 11 }, () => fileUrl('t1')) }],
    ['a date written as text', { 'senasa.expirationDate': '2027-05-10' }],
  ])('cannot store %s', async (_, data) => {
    await assertFails(save(carrier('t1'), 't1', data))
  })

  it('cannot fake the time of the update', async () => {
    await assertFails(
      updateDoc(doc(carrier('t1'), 'transportistas/t1'), { photoUrl: fileUrl('t1'), updatedAt: Timestamp.fromMillis(0) })
    )
  })

  it('cannot reach anyone else', async () => {
    const db = carrier('t1')
    await assertFails(getDoc(doc(db, 'transportistas/t2')))
    await assertFails(save(db, 't2', { photoUrl: fileUrl('t2') }))
    await assertFails(getDocs(collection(db, 'transportistas')))
    await assertFails(getDocs(query(collection(db, 'transportistas'), where('uniqueLink', '==', 'link-t1'))))
    await assertFails(deleteDoc(doc(db, 'transportistas/t1')))
    await assertFails(getDoc(doc(db, 'configuration/general')))
    await assertFails(deleteDoc(doc(db, 'formAttempts/t2')))
  })

  it('loses access when deactivated', async () => {
    await assertFails(getDoc(doc(carrier('t3'), 'transportistas/t3')))
    await assertFails(save(carrier('t3'), 't3', { photoUrl: fileUrl('t3') }))
  })

  it('loses access when the link is replaced', async () => {
    await asOwner((db) => updateDoc(doc(db, 'transportistas/t1'), { uniqueLink: 'nuevo' }))
    await assertFails(getDoc(doc(carrier('t1'), 'transportistas/t1')))
    await assertFails(save(carrier('t1'), 't1', { photoUrl: fileUrl('t1') }))
    await assertSucceeds(getDoc(doc(carrier('t1', 'nuevo'), 'transportistas/t1')))
  })
})

describe('an active admin', () => {
  it('keeps full access from the panel', async () => {
    const db = user('admin')
    await assertSucceeds(getDocs(collection(db, 'transportistas')))
    await assertSucceeds(getDoc(doc(db, 'transportistas/t3')))
    await assertSucceeds(save(db, 't1', { phone: '1144445555', enabled: true }))
    await assertSucceeds(save(db, 't1', { 'senasa.url': fileUrl('t1') }))
    await assertSucceeds(addDoc(collection(db, 'transportistas'), carrierData('t9')))
    await assertSucceeds(deleteDoc(doc(db, 'transportistas/t2')))
    await assertSucceeds(getDoc(doc(db, 'configuration/general')))
    await assertSucceeds(setDoc(doc(db, 'configuration/general'), { warningDays: 20 }, { merge: true }))
    await assertSucceeds(getDoc(doc(db, 'users/admin')))
  })
})
