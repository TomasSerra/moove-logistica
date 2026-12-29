import * as React from "react"

import { cn } from "@/lib/utils"

interface SwitchProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}

const Switch = React.forwardRef<HTMLButtonElement, SwitchProps>(
  ({ checked, onCheckedChange, className, ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative h-8 w-[3.25rem] shrink-0 rounded-full border border-transparent transition-colors duration-200 after:absolute after:-inset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-45",
        checked ? "bg-status-valid" : "border-input bg-secondary",
        className
      )}
      {...props}
    >
      <span
        className={cn(
          "absolute left-[3px] top-1/2 size-[1.6rem] -translate-y-1/2 rounded-full bg-white shadow-[0_2px_5px_hsl(0_0%_0%/0.28),inset_0_-2px_3px_hsl(0_0%_0%/0.07)] transition-transform duration-200 ease-out",
          checked && "translate-x-[1.2rem]"
        )}
      />
    </button>
  )
)
Switch.displayName = "Switch"

export { Switch }
