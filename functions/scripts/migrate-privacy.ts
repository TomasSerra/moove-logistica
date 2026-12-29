/**
 * Invalidates everything that was readable before the rules were closed: replaces the
 * access token of every carrier file, and the link of every carrier.
 * Only simulates unless it gets --apply. Steps in docs/migracion-privacidad.md
 *
 *   node scripts/migrate-privacy.ts --project ID --bucket NAME [--apply] [--delete-orphans]
 */
import { randomUUID } from 'node:crypto'
import { parseArgs } from 'node:util'
import { initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'

const { values: options } = parseArgs({
  options: {
    project: { type: 'string' },
    bucket: { type: 'string' },
    apply: { type: 'boolean', default: false },
    'delete-orphans': { type: 'boolean', default: false },
  },
})
if (!options.project || !options.bucket) {
  console.error('Faltan datos. Uso: node scripts/migrate-privacy.ts --project ID --bucket NOMBRE [--apply] [--delete-orphans]')
  process.exit(1)
}

const ROOT = 'transportistas/'
const DAY_MS = 24 * 60 * 60 * 1000

initializeApp({ projectId: options.project, storageBucket: options.bucket })
const db = getFirestore()
const bucket = getStorage().bucket()
const carriers = db.collection('transportistas')
// Carriers already done, so a second run does not change links that were already sent.
const progressRef = db.collection('migrations').doc('privacy')

const pathOf = (url: string): string | null => {
  const match = url.match(/\/o\/(.+?)\?/)
  return match ? decodeURIComponent(match[1]) : null
}

/** Copies a stored value, passing every file URL inside it through `replace`. */
function mapUrls(value: unknown, replace: (url: string, path: string) => string): unknown {
  if (typeof value === 'string') {
    const path = pathOf(value)
    return path ? replace(value, path) : value
  }
  if (Array.isArray(value)) return value.map((item) => mapUrls(item, replace))
  if (value && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mapUrls(item, replace)]))
  }
  return value
}

const [[files], snapshot, progress] = await Promise.all([
  bucket.getFiles({ prefix: ROOT }),
  carriers.get(),
  progressRef.get(),
])
const done = new Set<string>((progress.get('carriers') as string[] | undefined) ?? [])
const pending = snapshot.docs.filter(({ id }) => !done.has(id))

const referenced = new Set<string>()
snapshot.docs.forEach((carrier) =>
  mapUrls(carrier.data(), (url, path) => {
    referenced.add(path)
    return url
  })
)
const existing = new Set(files.map(({ name }) => name))
const missing = [...referenced].filter((path) => !existing.has(path))
// A recent file may belong to an upload that is still being saved.
const orphans = files.filter(
  ({ name, metadata }) => !referenced.has(name) && Date.now() - Date.parse(String(metadata.timeCreated)) > DAY_MS
)

console.log(options.apply ? 'CORRIDA REAL' : 'SIMULACIÓN: no se cambia nada. Para aplicar, agrega --apply')
console.log(`Transportistas: ${snapshot.size} (${pending.length} por migrar, ${snapshot.size - pending.length} ya migrados)`)
console.log(`Archivos: ${files.length}`)
console.log(`Archivos que ningún transportista usa, de más de un día: ${orphans.length}`)
orphans.forEach(({ name }) => console.log(`  ${name}`))
if (missing.length > 0) {
  console.log(`Documentos cuyo archivo ya no existe: ${missing.length}`)
  missing.forEach((path) => console.log(`  ${path}`))
}

if (options.apply) {
  const oldUrls: string[] = []
  const replaceToken = async (file: (typeof files)[number]) => {
    const token = randomUUID()
    await file.setMetadata({ metadata: { firebaseStorageDownloadTokens: token } })
    return token
  }

  for (const { id, ref } of pending) {
    const tokens = new Map<string, string>()
    for (const file of files.filter(({ name }) => name.startsWith(`${ROOT}${id}/`))) {
      tokens.set(file.name, await replaceToken(file))
    }

    // Reads the record again, so a document saved in the meantime is not lost.
    await db.runTransaction(async (transaction) => {
      const data = (await transaction.get(ref)).data()
      if (!data) return
      const updated = mapUrls(data, (url, path) => {
        const token = tokens.get(path)
        if (!token) return url
        oldUrls.push(url)
        const next = new URL(url)
        next.searchParams.set('token', token)
        return next.href
      }) as Record<string, unknown>
      transaction.update(ref, { ...updated, uniqueLink: randomUUID() })
      transaction.set(progressRef, { carriers: FieldValue.arrayUnion(id) }, { merge: true })
    })
    console.log(`Migrado ${id}: ${tokens.size} archivos y link nuevo`)
  }

  // Files left behind by deleted carriers
  const known = new Set(snapshot.docs.map(({ id }) => id))
  for (const file of files.filter(({ name }) => !known.has(name.slice(ROOT.length).split('/')[0]))) {
    await replaceToken(file)
  }

  if (options['delete-orphans']) {
    for (const file of orphans) await file.delete({ ignoreNotFound: true })
    console.log(`Archivos sin uso borrados: ${orphans.length}`)
  }
  // Proves it from outside, the way someone who copied a URL would open it.
  const stillOpen: string[] = []
  for (const url of new Set(oldUrls)) {
    const response = await fetch(url)
    await response.body?.cancel()
    if (response.ok) stillOpen.push(url)
  }
  console.log(`URLs anteriores comprobadas: ${new Set(oldUrls).size}, siguen abriendo: ${stillOpen.length}`)
  if (stillOpen.length > 0) {
    console.log('ATENCIÓN: esos archivos siguen accesibles con la URL anterior:')
    stillOpen.forEach((url) => console.log(`  ${pathOf(url)}`))
  }
  console.log('Listo. Los links anteriores ya no funcionan: envía los nuevos desde el panel.')
}
