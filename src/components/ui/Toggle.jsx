import { cn } from '@/lib/cn'

export default function Toggle({
  checked = false,
  onChange,
  label,
  disabled = false,
  className,
  ...props
}) {
  return (
    <button
      {...props}
      className={cn('ui-toggle', checked && 'is-checked', className)}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={props['aria-label'] ?? label}
      disabled={disabled || !onChange}
      onClick={() => onChange?.(!checked)}
    >
      {label && <span className="ui-toggle__label">{label}</span>}
      <span className="ui-toggle__track" aria-hidden="true">
        <span className="ui-toggle__thumb" />
      </span>
    </button>
  )
}
