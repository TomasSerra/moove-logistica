import type { RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken } from 'firebase/auth'
import { Timestamp, connectFirestoreEmulator, doc, getDoc, getFirestore, setDoc, type Firestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import { PROJECT_ID, seed, startEnvironment } from './environment'

let env: RulesTestEnvironment
let app: FirebaseApp

beforeAll(async () => {
  env = await startEnvironment()
  app = initializeApp({ projectId: PROJECT_ID, apiKey: 'demo' }, 'open-form')
  connectAuthEmulator(getAuth(app), 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(getFirestore(app), '127.0.0.1', 8180)
  connectFunctionsEmulator(getFunctions(app, 'southamerica-east1'), '127.0.0.1', 5001)
})
beforeEach(() => seed(env))
afterAll(() => Promise.all([env.cleanup(), deleteApp(app)]))

const openForm = async (link: unknown, idNumber: unknown) => {
  const call = httpsCallable<unknown, { token: string; carrierId: string; criticalDays?: number }>(
    getFunctions(app, 'southamerica-east1'),
    'openForm'
  )
  return (await call({ link, idNumber })).data
}
const rejection = (link: unknown, idNumber: unknown) =>
  openForm(link, idNumber).then(
    () => 'accepted',
    (error: { code: string }) => error.code
  )

it.each(['28456123', '28.456.123', ' 28 456 123 '])('opens the form with "%s", for that carrier only', async (typed) => {
  const { token, carrierId, criticalDays } = await openForm('link-t1', typed)
  expect(carrierId).toBe('t1')
  expect(criticalDays).toBe(7)

  await signInWithCustomToken(getAuth(app), token)
  const db = getFirestore(app)
  expect((await getDoc(doc(db, 'transportistas/t1'))).get('firstName')).toBe('Juan')
  await expect(getDoc(doc(db, 'transportistas/t2'))).rejects.toMatchObject({ code: 'permission-denied' })
})

it('tells apart a wrong ID number from a link that does not work', async () => {
  expect(await rejection('link-t1', '11111111')).toBe('functions/permission-denied')
  expect(await rejection('no-existe', '28456123')).toBe('functions/not-found')
  expect(await rejection('link-t3', '28456123')).toBe('functions/not-found')
})

it.each([
  ['nothing', undefined, undefined],
  ['no ID number', 'link-t1', ''],
  ['letters', 'link-t1', 'abc'],
  ['an object as link', { a: 1 }, '28456123'],
])('rejects %s', async (_, link, idNumber) => {
  expect(await rejection(link, idNumber)).toBe('functions/invalid-argument')
})

it('locks after five wrong tries, even with the right number, and lets go later', async () => {
  for (let attempt = 1; attempt <= 4; attempt++) {
    expect(await rejection('link-t1', '11111111')).toBe('functions/permission-denied')
  }
  expect(await rejection('link-t1', '11111111')).toBe('functions/resource-exhausted')
  expect(await rejection('link-t1', '28456123')).toBe('functions/resource-exhausted')
  expect(await rejection('link-t2', '28456123')).toBe('accepted')

  await env.withSecurityRulesDisabled((context) =>
    setDoc(doc(context.firestore() as unknown as Firestore, 'formAttempts/t1'), {
      failed: 0,
      lockedUntil: Timestamp.fromMillis(Date.now() - 1000),
    })
  )
  expect(await rejection('link-t1', '28456123')).toBe('accepted')
})

it('does not let simultaneous guesses past the limit', async () => {
  const codes = await Promise.all(Array.from({ length: 12 }, (_, index) => rejection('link-t1', `${10000000 + index}`)))
  expect(codes.filter((code) => code === 'functions/permission-denied').length).toBeLessThanOrEqual(4)
  expect(await rejection('link-t1', '28456123')).toBe('functions/resource-exhausted')
})
