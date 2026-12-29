import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import type { RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { Timestamp, doc, getDoc, setDoc, type Firestore } from 'firebase/firestore'
import { getDownloadURL, ref, uploadBytes, type FirebaseStorage } from 'firebase/storage'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { PROJECT_ID, carrierData, seed, startEnvironment } from './environment'

const run = promisify(execFile)
const migrate = async (...flags: string[]) =>
  (
    await run('node', ['scripts/migrate-privacy.ts', '--project', PROJECT_ID, '--bucket', PROJECT_ID, ...flags], {
      cwd: 'functions',
      env: {
        ...process.env,
        FIRESTORE_EMULATOR_HOST: '127.0.0.1:8180',
        FIREBASE_STORAGE_EMULATOR_HOST: '127.0.0.1:9199',
      },
    })
  ).stdout

let env: RulesTestEnvironment
let photoUrl: string
let vehicleUrl: string

const read = async (id: string) => {
  let data: Record<string, unknown> | undefined
  await env.withSecurityRulesDisabled(async (context) => {
    data = (await getDoc(doc(context.firestore() as unknown as Firestore, 'transportistas', id))).data()
  })
  return data!
}
const status = async (url: string) => (await fetch(url)).status

beforeAll(async () => {
  env = await startEnvironment()
  await seed(env)
  await env.withSecurityRulesDisabled(async (context) => {
    const storage = context.storage() as unknown as FirebaseStorage
    const upload = async (name: string) => {
      const file = ref(storage, `transportistas/${name}`)
      await uploadBytes(file, new Uint8Array(10), { contentType: 'image/jpeg' })
      return getDownloadURL(file)
    }
    photoUrl = await upload('t1/foto.jpg')
    vehicleUrl = await upload('t1/vehiculo.jpg')
    await upload('borrado/dni.jpg')
    await setDoc(
      doc(context.firestore() as unknown as Firestore, 'transportistas/t1'),
      carrierData('t1', { photoUrl, vehicleImages: { urls: [vehicleUrl] } })
    )
  })
})
afterAll(() => env.cleanup())

it('changes nothing until asked to', async () => {
  const before = await read('t1')
  expect(await migrate()).toContain('SIMULACIÓN')
  expect(await read('t1')).toEqual(before)
  expect(await status(photoUrl)).toBe(200)
})

it('replaces the link and every file token, and keeps everything else', async () => {
  const before = await read('t1')
  const output = await migrate('--apply')
  const after = await read('t1')

  expect(after.uniqueLink).not.toBe(before.uniqueLink)

  const { urls } = after.vehicleImages as { urls: string[] }
  const token = (url: string) => new URL(url).searchParams.get('token')
  for (const [before, now] of [
    [photoUrl, after.photoUrl as string],
    [vehicleUrl, urls[0]],
  ]) {
    expect(token(now)).not.toBe(token(before))
    expect(new URL(now).pathname).toBe(new URL(before).pathname)
    expect(await status(now)).toBe(200)
  }
  // The emulator adds tokens instead of replacing them, so old URLs keep opening here.
  // The script checks them itself, which is what matters in the real project.
  expect(output).toContain('URLs anteriores comprobadas: 2')

  const untouched = ['firstName', 'phone', 'idDocument', 'driverLicense', 'active', 'enabled', 'createdAt']
  for (const field of untouched) expect(after[field]).toEqual(before[field])
  expect((after.driverLicense as { expirationDate: unknown }).expirationDate).toBeInstanceOf(Timestamp)
})

it('does not change the new links when it runs again', async () => {
  const before = await read('t1')
  expect(await migrate('--apply')).toContain('0 por migrar')
  expect(await read('t1')).toEqual(before)
})
