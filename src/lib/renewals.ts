/**
 * While a document is being renewed its new files are stored before its new date.
 * Remembering which files are new lets the carrier reload halfway and carry on.
 */
type Replaced = Record<string, string>

const storageKey = (transportistaId: string) => `moove-renew-${transportistaId}`

export function readReplaced(transportistaId: string): Replaced {
  try {
    return JSON.parse(localStorage.getItem(storageKey(transportistaId)) ?? '{}') as Replaced
  } catch {
    return {}
  }
}

export function rememberReplaced(transportistaId: string, path: string, url: string): void {
  try {
    const replaced = { ...readReplaced(transportistaId), [path]: url }
    localStorage.setItem(storageKey(transportistaId), JSON.stringify(replaced))
  } catch {
    // Storage blocked: reloading just asks for the file again.
  }
}

export function forgetReplaced(transportistaId: string, paths: string[]): void {
  try {
    const replaced = readReplaced(transportistaId)
    paths.forEach((path) => delete replaced[path])
    localStorage.setItem(storageKey(transportistaId), JSON.stringify(replaced))
  } catch {
    // Nothing to clean when storage is blocked.
  }
}
