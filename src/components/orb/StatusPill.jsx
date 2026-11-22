import { orbStates } from './orbStates'

export default function StatusPill({
  state,
  toolName = '',
  visuallyHidden = false,
}) {
  const status = orbStates[state] ?? orbStates.idle
  const label = toolName || status.label

  return (
    <div
      className={`orb-status orb-status--${state}${visuallyHidden ? ' orb-status--visually-hidden' : ''}`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <span className="orb-status__dot" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}
