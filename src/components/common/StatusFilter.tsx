import { cn } from '@/lib/utils'
import { SegmentedControl, type SegmentedControlProps } from './SegmentedControl'

/** Phones show every option on two lines instead of hiding some behind a sideways scroll. */
export function StatusFilter<T extends string>(props: Omit<SegmentedControlProps<T>, 'className' | 'iconOnly'>) {
  const { segments, value, onChange, label } = props
  return (
    <>
      <div role="group" aria-label={label} className="flex flex-wrap gap-2 sm:hidden">
        {segments.map(({ value: option, label: text, count }) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === value}
            onClick={() => onChange(option)}
            className={cn(
              'flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              option === value ? 'bg-foreground text-background' : 'bg-secondary text-foreground'
            )}
          >
            {text}
            {count !== undefined && <span className="text-xs font-medium tabular-nums opacity-75">{count}</span>}
          </button>
        ))}
      </div>
      <SegmentedControl {...props} className="max-sm:hidden" />
    </>
  )
}
