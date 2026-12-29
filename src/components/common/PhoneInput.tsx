import { forwardRef, type ComponentProps } from 'react'
import { Input } from '@/components/ui/input'

/** Digits only, with the country code fixed in front. */
export const PhoneInput = forwardRef<HTMLInputElement, ComponentProps<'input'>>((props, ref) => (
  <div className="relative">
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 left-0 grid w-14 place-items-center border-r border-input text-sm font-medium text-muted-foreground"
    >
      +54
    </span>
    <Input ref={ref} type="tel" inputMode="numeric" placeholder="1123456789" {...props} className="pl-[4.5rem] tabular-nums" />
  </div>
))
PhoneInput.displayName = 'PhoneInput'
