import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'
import { HttpsError, onCall } from 'firebase-functions/v2/https'

initializeApp()

const MAX_ATTEMPTS = 5
const LOCK_MS = 15 * 60 * 1000

const normalizeIdNumber = (value: unknown) => String(value ?? '').replace(/\D/g, '')

/**
 * Checks a form link and the carrier's ID number, and returns a token that only
 * works for that carrier. Nothing about the carrier leaves the server before that.
 *
 * The token carries the link it was issued for: the security rules compare it with
 * the stored one, so replacing the link ends every session opened with the old one.
 */
export const openForm = onCall(
  { region: 'southamerica-east1', maxInstances: 5 },
  async ({ data }): Promise<{ token: string; carrierId: string; criticalDays?: number; warningDays?: number }> => {
    const link: unknown = data?.link
    const typed = normalizeIdNumber(data?.idNumber)
    if (typeof link !== 'string' || !link || link.length > 100 || !typed || typed.length > 20) {
      throw new HttpsError('invalid-argument', 'A link and an ID number are required.')
    }

    const db = getFirestore()
    const matches = await db
      .collection('transportistas')
      .where('uniqueLink', '==', link)
      .where('active', '==', true)
      .limit(1)
      .get()
    if (matches.empty) throw new HttpsError('not-found', 'Unknown link.')

    const carrier = matches.docs[0]
    const attemptsRef = db.collection('formAttempts').doc(carrier.id)

    // The count is saved in the same transaction that reads it, so sending many guesses
    // at once does not get around the limit.
    const outcome = await db.runTransaction(async (transaction) => {
      const attempts = (await transaction.get(attemptsRef)).data()
      const lockedUntil = attempts?.lockedUntil as Timestamp | undefined
      if (lockedUntil && lockedUntil.toMillis() > Date.now()) return 'locked'

      if (typed === normalizeIdNumber(carrier.get('idDocument.number'))) {
        if (attempts) transaction.delete(attemptsRef)
        return 'verified'
      }

      const failed = ((attempts?.failed as number | undefined) ?? 0) + 1
      if (failed < MAX_ATTEMPTS) {
        transaction.set(attemptsRef, { failed })
        return 'mismatch'
      }
      transaction.set(attemptsRef, { failed: 0, lockedUntil: Timestamp.fromMillis(Date.now() + LOCK_MS) })
      return 'locked'
    })

    if (outcome === 'locked') throw new HttpsError('resource-exhausted', 'Too many attempts.')
    if (outcome === 'mismatch') throw new HttpsError('permission-denied', 'The ID number does not match.')

    // Carriers cannot read the configuration, and the form needs to know what is about to expire.
    const config = (await db.doc('configuration/general').get()).data()
    const { criticalDays, warningDays } = config ?? {}

    const token = await getAuth().createCustomToken(`carrier_${carrier.id}`, {
      carrierId: carrier.id,
      formLink: link,
    })
    return {
      token,
      carrierId: carrier.id,
      ...(typeof criticalDays === 'number' && { criticalDays }),
      ...(typeof warningDays === 'number' && { warningDays }),
    }
  }
)
