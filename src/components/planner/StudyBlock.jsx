import { formatPlannerTime, fromMinutes, toMinutes } from './plannerUtils'

export default function StudyBlock({ event, onKeyDown, onDragStart, onDelete }) {
  const endTime = formatPlannerTime(fromMinutes(toMinutes(event.time) + event.duration))

  return (
    <article
      className="planner-event planner-event--study"
      tabIndex={0}
      draggable
      data-event-id={event.id}
      aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"
      aria-label={`${event.title}, ${formatPlannerTime(event.time)} to ${endTime}. Drag to reschedule or use arrow keys to move by day or 30 minutes.`}
      onKeyDown={(keyboardEvent) => {
        if (keyboardEvent.target === keyboardEvent.currentTarget) onKeyDown(keyboardEvent, event)
      }}
      onDragStart={(dragEvent) => onDragStart(dragEvent, event)}
    >
      <span className="planner-event__title">{event.title}</span>
      <time className="planner-event__time" dateTime={`${event.date}T${event.time}`}>
        {formatPlannerTime(event.time)}
      </time>
      <span className="planner-event__detail">{event.detail}</span>
      <button
        className="planner-event__delete"
        type="button"
        aria-label={`Delete calendar event: ${event.title}`}
        onClick={() => onDelete(event)}
      >
        <span aria-hidden="true">×</span>
      </button>
    </article>
  )
}
