const MIN_VISIBLE_MS = 600
const FADE_MS = 350

/** Fades out the splash painted by index.html. Safe to call more than once. */
export function hideSplash(): void {
  const splash = document.getElementById('splash')
  if (!splash || splash.dataset.leaving) return
  splash.dataset.leaving = 'true'

  // performance.now() counts from navigation start, so a slow load adds no extra wait.
  const wait = Math.max(0, MIN_VISIBLE_MS - performance.now())
  window.setTimeout(() => {
    splash.classList.add('is-leaving')
    window.setTimeout(() => splash.remove(), FADE_MS)
  }, wait)
}
