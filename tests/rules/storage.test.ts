import { assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, serverTimestamp, updateDoc, type Firestore } from 'firebase/firestore'
import {
  deleteObject,
  getDownloadURL,
  listAll,
  ref,
  uploadBytes,
  type FirebaseStorage,
} from 'firebase/storage'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
import { seed, startEnvironment } from './environment'

let env: RulesTestEnvironment
const JPG = { contentType: 'image/jpeg' }
// Unique like the app's own names: clearStorage leaves behind what earlier runs uploaded.
const fresh = (extension = 'jpg') => `${crypto.randomUUID()}.${extension}`
const bytes = (size = 10) => new Uint8Array(size)

beforeAll(async () => {
  env = await startEnvironment()
})
beforeEach(async () => {
  await Promise.all([seed(env), env.clearStorage()])
  await env.withSecurityRulesDisabled(async (context) => {
    const storage = context.storage() as unknown as FirebaseStorage
    await Promise.all(
      ['t1', 't2', 't3'].map((id) => uploadBytes(ref(storage, `transportistas/${id}/dni.jpg`), bytes(), JPG))
    )
  })
})
afterAll(() => env.cleanup())

const anonymous = () => env.unauthenticatedContext().storage() as unknown as FirebaseStorage
const user = (uid: string) => env.authenticatedContext(uid).storage() as unknown as FirebaseStorage
const carrier = (id: string, formLink = `link-${id}`) =>
  env.authenticatedContext(`carrier_${id}`, { carrierId: id, formLink }).storage() as unknown as FirebaseStorage

const file = (storage: FirebaseStorage, id: string, name = 'dni.jpg') => ref(storage, `transportistas/${id}/${name}`)

async function expectNoAccess(storage: FirebaseStorage, id: string) {
  await assertFails(getDownloadURL(file(storage, id)))
  await assertFails(listAll(ref(storage, `transportistas/${id}`)))
  await assertFails(uploadBytes(file(storage, id, fresh()), bytes(), JPG))
  await assertFails(uploadBytes(file(storage, id), bytes(), JPG))
  await assertFails(deleteObject(file(storage, id)))
}

describe('no access', () => {
  it('without a session', () => expectNoAccess(anonymous(), 't1'))
  it('with an account that is not an admin', () => expectNoAccess(user('someone'), 't1'))
  it('with a deactivated admin', () => expectNoAccess(user('exadmin'), 't1'))
  it("to another carrier's files", () => expectNoAccess(carrier('t1'), 't2'))
  it('for a deactivated carrier', () => expectNoAccess(carrier('t3'), 't3'))
  it('after the link is replaced', async () => {
    await env.withSecurityRulesDisabled((context) =>
      updateDoc(doc(context.firestore() as unknown as Firestore, 'transportistas/t1'), { uniqueLink: 'nuevo' })
    )
    await expectNoAccess(carrier('t1'), 't1')
  })
})

describe('a carrier in their folder', () => {
  it('uploads, reads and deletes', async () => {
    const storage = carrier('t1')
    const photo = file(storage, 't1', fresh())
    await assertSucceeds(uploadBytes(photo, bytes(), JPG))
    await assertSucceeds(uploadBytes(file(storage, 't1', fresh('pdf')), bytes(), { contentType: 'application/pdf' }))
    await assertSucceeds(getDownloadURL(photo))
    await assertSucceeds(deleteObject(file(storage, 't1')))
  })

  it('stores the URL it gets after uploading, also from the emulator', async () => {
    const context = env.authenticatedContext('carrier_t1', { carrierId: 't1', formLink: 'link-t1' })
    const photo = file(context.storage() as unknown as FirebaseStorage, 't1', fresh())
    await uploadBytes(photo, bytes(), JPG)
    const photoUrl = await getDownloadURL(photo)
    await assertSucceeds(
      updateDoc(doc(context.firestore() as unknown as Firestore, 'transportistas/t1'), {
        photoUrl,
        'vehicleImages.urls': [photoUrl],
        updatedAt: serverTimestamp(),
      })
    )
  })

  it('cannot list or overwrite', async () => {
    const storage = carrier('t1')
    await assertFails(listAll(ref(storage, 'transportistas/t1')))
    await assertFails(uploadBytes(file(storage, 't1'), bytes(), JPG))
  })

  it('cannot upload other formats or more than 10 MB', async () => {
    const storage = carrier('t1')
    await assertFails(uploadBytes(file(storage, 't1', fresh('svg')), bytes(), { contentType: 'image/svg+xml' }))
    await assertFails(uploadBytes(file(storage, 't1', fresh('html')), bytes(), { contentType: 'text/html' }))
    await assertFails(uploadBytes(file(storage, 't1', fresh()), bytes(10 * 1024 * 1024 + 1), JPG))
  })

  it('cannot leave the carriers folder', async () => {
    await assertFails(uploadBytes(ref(carrier('t1'), `otra/${fresh()}`), bytes(), JPG))
  })
})

describe('an active admin', () => {
  it('manages every file', async () => {
    const storage = user('admin')
    await assertSucceeds(getDownloadURL(file(storage, 't1')))
    await assertSucceeds(listAll(ref(storage, 'transportistas/t1')))
    await assertSucceeds(uploadBytes(file(storage, 't1'), bytes(), JPG))
    await assertSucceeds(deleteObject(file(storage, 't1')))
  })
})
