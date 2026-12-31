import { CalendarDays, ExternalLink } from 'lucide-react'
import Button from '@/components/ui/Button'

function formatTime(value) {
  const date = new Date(value)
  return Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
    : value
}

export default function CalendarConfirmation({ confirmation, onResolve }) {
  const isPending = confirmation.status === 'pending'
  const isProcessing = confirmation.status === 'processing'
  const canResolve = isPending || isProcessing
  const statusText = {
    confirmed: 'Added to Google Calendar.',
    cancelled: 'Event cancelled.',
    expired: 'This confirmation expired. Ask Ruben to prepare it again.',
    failed: 'The event could not be added.',
    processing: 'Adding event to Google Calendar…',
  }[confirmation.status]

  return (
    <section className="chat-calendar-confirmation" aria-label="Google Calendar event confirmation">
      <header className="chat-calendar-confirmation__header">
        <CalendarDays size={15} aria-hidden="true" />
        <span>{canResolve ? 'CONFIRM CALENDAR EVENT' : 'GOOGLE CALENDAR'}</span>
      </header>
      <h3>{confirmation.title}</h3>
      <p className="chat-calendar-confirmation__time">
        {formatTime(confirmation.start)} – {formatTime(confirmation.end)}
      </p>
      {confirmation.location && <p>{confirmation.location}</p>}
      {canResolve && (
        <div className="chat-calendar-confirmation__actions">
          <Button
            variant="primary"
            disabled={isProcessing}
            onClick={() => onResolve(confirmation.id, 'confirm')}
          >
            {isProcessing ? 'Adding…' : 'Add to Calendar'}
          </Button>
          <Button
            variant="ghost"
            disabled={isProcessing}
            onClick={() => onResolve(confirmation.id, 'cancel')}
          >
            Cancel
          </Button>
        </div>
      )}
      {!isPending && <p className="chat-calendar-confirmation__status" role="status">{statusText}</p>}
      {confirmation.error && (
        <p className="chat-calendar-confirmation__error" role="alert">{confirmation.error}</p>
      )}
      {confirmation.htmlLink && confirmation.status === 'confirmed' && (
        <a href={confirmation.htmlLink} target="_blank" rel="noreferrer">
          Open event <ExternalLink size={12} aria-hidden="true" />
        </a>
      )}
    </section>
  )
}
