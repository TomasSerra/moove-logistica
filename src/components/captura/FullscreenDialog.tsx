import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface FullscreenDialogProps {
  title: string
  onClose: () => void
  footer?: ReactNode
  children: ReactNode
}

/**
 * Black full-screen layer for the camera and the photos. It is a native `<dialog>`, so the
 * back gesture on Android closes it instead of leaving the form.
 */
export function FullscreenDialog({ title, onClose, footer, children }: FullscreenDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  // It can sit on top of another dialog, which would also react to the Escape key.
  useEffect(() => {
    const keepEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') event.stopPropagation()
    }
    window.addEventListener('keydown', keepEscape, true)
    return () => window.removeEventListener('keydown', keepEscape, true)
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        // File inputs also emit `cancel`, and it bubbles.
        if (event.target !== event.currentTarget) return
        event.preventDefault()
        onClose()
      }}
      className="pointer-events-auto m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-black p-0 text-white backdrop:bg-black"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-center gap-3 px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <h2 className="min-w-0 flex-1 truncate font-semibold">{title}</h2>
          <button
            type="button"
            aria-label="Cerrar"
            onClick={onClose}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-white/15 transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </header>
        <div className="relative min-h-0 flex-1">{children}</div>
        {footer && (
          <footer className="px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
            <div className="mx-auto w-full max-w-md">{footer}</div>
          </footer>
        )}
      </div>
    </dialog>
  )
}
