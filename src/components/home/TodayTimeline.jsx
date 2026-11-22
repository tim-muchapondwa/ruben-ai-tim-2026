import { CalendarDays } from 'lucide-react'
import EmptyState from '@/components/ui/EmptyState'
import GlassPanel from '@/components/ui/GlassPanel'

const DAY_START = 7 * 60
const DAY_END = 23 * 60
const TRACK_HEIGHT = 56

function toMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

function formatTime(date) {
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

function getEventPosition(time) {
  return ((toMinutes(time) - DAY_START) / (DAY_END - DAY_START)) * 100
}

export default function TodayTimeline({ events, now }) {
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const nowPosition = Math.min(
    100,
    Math.max(0, ((nowMinutes - DAY_START) / (DAY_END - DAY_START)) * 100),
  )
  const trackHeight = ((DAY_END - DAY_START) / 60) * TRACK_HEIGHT
  const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

  return (
    <GlassPanel as="section" tier={1} className="home-timeline" aria-labelledby="home-timeline-title">
      <header className="home-panel-heading">
        <div>
          <span className="home-section-heading__eyebrow">TODAY</span>
          <h2 id="home-timeline-title" className="home-section-heading__title">Your timeline</h2>
        </div>
        <CalendarDays size={18} aria-hidden="true" />
      </header>
      {events.length === 0 ? (
        <EmptyState
          className="home-empty"
          icon={<CalendarDays size={20} />}
          title="A clear day"
          description="Nothing is on your timeline yet."
        />
      ) : (
        <div
          className="home-timeline__track"
          role="group"
          style={{ height: `${trackHeight}px` }}
          aria-label="Today’s schedule from 7 AM to 11 PM"
        >
          <div className="home-timeline__axis" aria-hidden="true">
            {[7, 11, 15, 19, 23].map((hour) => (
              <span
                key={hour}
                className="home-timeline__axis-label"
                style={{ top: `${((hour * 60 - DAY_START) / (DAY_END - DAY_START)) * 100}%` }}
              >
                {formatTime(new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour))}
              </span>
            ))}
          </div>
          <div
            className="home-timeline__now"
            role="note"
            style={{ top: `${nowPosition}%` }}
            aria-label={`Current time ${formatTime(now)}`}
          >
            <span className="home-timeline__now-label">NOW</span>
            <span className="home-timeline__now-line" />
          </div>
          <ol className="home-timeline__events">
            {events.map((event) => (
              <li
                className="home-timeline__event"
                key={event.id}
                style={{ top: `${getEventPosition(event.time)}%` }}
              >
                <time dateTime={`${date}T${event.time}`} className="home-timeline__time">
                  {event.time}
                </time>
                <div className="home-timeline__event-copy">
                  <span className="home-timeline__event-title">{event.title}</span>
                  <span className="home-timeline__event-detail">{event.detail}</span>
                </div>
                <span className="home-timeline__duration">{event.duration}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </GlassPanel>
  )
}
