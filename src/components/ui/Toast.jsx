import { AlertCircle, Check, X } from 'lucide-react'

export default function Toast({
  variant = 'success',
  title,
  message,
  onDismiss,
}) {
  if (!['success', 'error'].includes(variant)) {
    throw new RangeError(`Unknown Toast variant: ${variant}.`)
  }

  const isError = variant === 'error'
  const Icon = isError ? AlertCircle : Check

  return (
    <div
      className={`ui-toast ${isError ? 'ui-toast--error' : 'ui-toast--success'}`}
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
    >
      <Icon className="ui-toast__icon" size={18} aria-hidden="true" />
      <div className="ui-toast__content">
        <strong>{title}</strong>
        {message && <p>{message}</p>}
      </div>
      {onDismiss && (
        <button
          className="ui-toast__dismiss"
          type="button"
          aria-label="Dismiss notification"
          onClick={onDismiss}
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
