import { getDayDistance, formatPlannerTime } from './plannerUtils'

function getCountdown(date, today) {
  const distance = getDayDistance(today, date)
  if (distance < 0) return 'PAST'
  if (distance === 0) return 'TODAY'
  return `IN ${distance} ${distance === 1 ? 'DAY' : 'DAYS'}`
}

export default function ExamBlock({ event, today }) {
  return (
    <article
      className="planner-event planner-event--exam"
      aria-label={`Exam ${event.code}, ${event.title}, ${getCountdown(event.date, today)}`}
    >
      <span className="planner-event__code">{event.code}</span>
      <span className="planner-event__title">{event.title}</span>
      <time className="planner-event__time" dateTime={`${event.date}T${event.time}`}>
        {formatPlannerTime(event.time)}
      </time>
      <span className="planner-event__countdown">{getCountdown(event.date, today)}</span>
    </article>
  )
}
