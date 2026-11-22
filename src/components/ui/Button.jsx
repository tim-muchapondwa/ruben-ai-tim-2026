import { cn } from '@/lib/cn'

const variants = {
  primary: 'ui-button--primary',
  ghost: 'ui-button--ghost',
  icon: 'ui-button--icon',
}

export default function Button({
  variant = 'primary',
  className,
  type = 'button',
  children,
  ...props
}) {
  if (!Object.hasOwn(variants, variant)) {
    throw new RangeError(`Unknown Button variant: ${variant}.`)
  }

  return (
    <button
      className={cn('ui-button', variants[variant], className)}
      type={type}
      {...props}
    >
      {children}
    </button>
  )
}
