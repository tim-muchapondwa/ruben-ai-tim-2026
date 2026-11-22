import { cn } from '@/lib/cn'

const variants = {
  neutral: 'ui-pill--neutral',
  live: 'ui-pill--live',
  muted: 'ui-pill--muted',
  error: 'ui-pill--error',
}

export default function Pill({
  variant = 'neutral',
  className,
  children,
  ...props
}) {
  if (!Object.hasOwn(variants, variant)) {
    throw new RangeError(`Unknown Pill variant: ${variant}.`)
  }

  return (
    <span
      className={cn('ui-pill', variants[variant], className)}
      {...props}
    >
      {children}
    </span>
  )
}
