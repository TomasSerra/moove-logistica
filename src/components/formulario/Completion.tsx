import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'

interface CompletionProps {
  title: string
  description: string
  children?: ReactNode
}

const CONFETTI = ['hsl(84 72% 62%)', 'hsl(44 95% 60%)', 'hsl(146 55% 48%)']
const PIECES = 14

/** The end of the form: everything is in, and there is nothing left to do. */
export function Completion({ title, description, children }: CompletionProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => headingRef.current?.focus({ preventScroll: true }), [])

  return (
    <div className="mx-auto flex max-w-sm flex-col items-center px-4 py-10 text-center">
      <div className="seal" aria-hidden="true">
        <span className="seal-ring" />
        {Array.from({ length: PIECES }, (_, piece) => (
          <span
            key={piece}
            className="seal-confetti"
            style={
              {
                '--angle': `${(360 / PIECES) * piece}deg`,
                '--reach': piece % 2 ? '-6.75rem' : '-5.25rem',
                '--color': CONFETTI[piece % CONFETTI.length],
              } as CSSProperties
            }
          />
        ))}
        <span className="seal-disc tile-3d">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round">
            <path className="seal-tick" pathLength={1} d="m6.5 12.5 3.75 3.75 7.5-8" />
          </svg>
        </span>
      </div>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mt-9 animate-rise text-3xl font-bold tracking-tight outline-none [animation-delay:0.45s]"
      >
        {title}
      </h1>
      <p className="mt-3 animate-rise text-muted-foreground [animation-delay:0.55s]">{description}</p>
      {children && <div className="mt-7 animate-rise [animation-delay:0.65s]">{children}</div>}
    </div>
  )
}
