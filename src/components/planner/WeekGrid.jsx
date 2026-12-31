import { useEffect, useRef } from 'react'
import { DAY_END, DAY_START, fromMinutes, getWeekDays, HOUR_HEIGHT, SLOT_MINUTES, toDateKey, toMinutes } from './plannerUtils'
import ExamBlock from './ExamBlock'
import StudyBlock from './StudyBlock'
import DayStrip from './DayStrip'
import EmptyState from '@/components/ui/EmptyState'

function getEventStyle(event) {
  const top = ((toMinutes(event.time) - DAY_START) / 60) * HOUR_HEIGHT
  const height = Math.max(34, (event.duration / 60) * HOUR_HEIGHT - 4)
  return { top: `${top}px`, height: `${height}px` }
}

function formatDay(date) {
  return {
    weekday: new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(date),
    day: new Intl.DateTimeFormat(undefined, { day: 'numeric' }).format(date),
  }
}

export default function WeekGrid({
  weekStart,
  activeDate,
  now,
  events,
  onSelectDate,
  onMoveEvent,
  onDeleteEvent,
}) {
  const pendingFocusRef = useRef(null)
  const days = getWeekDays(weekStart)
  const todayKey = toDateKey(now)
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const nowTop = ((nowMinutes - DAY_START) / 60) * HOUR_HEIGHT
  const trackHeight = ((DAY_END - DAY_START) / 60) * HOUR_HEIGHT

  useEffect(() => {
    if (!pendingFocusRef.current) return
    const selector = `[data-event-id="${pendingFocusRef.current}"]`
    document.querySelector(selector)?.focus()
    pendingFocusRef.current = null
  }, [events])

  function startDrag(event, item) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', item.id)
  }

  function dropEvent(event, date) {
    event.preventDefault()
    const id = event.dataTransfer.getData('text/plain')
    if (!id) return

    const bounds = event.currentTarget.getBoundingClientRect()
    const minutesFromTop = ((event.clientY - bounds.top) / bounds.height) * (DAY_END - DAY_START)
    const snappedTime = Math.max(
      DAY_START,
      Math.min(DAY_END - SLOT_MINUTES, DAY_START + Math.round(minutesFromTop / SLOT_MINUTES) * SLOT_MINUTES),
    )
    onMoveEvent(id, date, fromMinutes(snappedTime))
  }

  function handleKeyboardMove(event, item) {
    const dayDelta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    const timeDelta = event.key === 'ArrowDown' ? SLOT_MINUTES : event.key === 'ArrowUp' ? -SLOT_MINUTES : 0
    if (!dayDelta && !timeDelta) return

    event.preventDefault()
    const itemIndex = days.findIndex((date) => toDateKey(date) === item.date)
    const nextIndex = Math.max(0, Math.min(days.length - 1, itemIndex + dayDelta))
    const nextDate = toDateKey(days[nextIndex])
    const nextTime = fromMinutes(Math.min(
      DAY_END - SLOT_MINUTES,
      Math.max(DAY_START, toMinutes(item.time) + timeDelta),
    ))
    pendingFocusRef.current = item.id
    onMoveEvent(item.id, nextDate, nextTime)
  }

  return (
    <section className="planner-calendar" aria-label="Weekly calendar">
      <DayStrip
        days={days}
        todayKey={todayKey}
        activeDate={activeDate}
        onSelectDate={onSelectDate}
      />
      {events.length === 0 && (
        <EmptyState
          className="planner-calendar__empty"
          title="A clear week"
          description="Your events and study blocks will show up here."
        />
      )}
      <div className="planner-week-grid-scroll">
        <div className="planner-week-grid" style={{ '--planner-track-height': `${trackHeight}px` }}>
          <div className="planner-week-grid__header">
            <span className="planner-week-grid__gutter">TIME</span>
            {days.map((date) => {
              const dateKey = toDateKey(date)
              const day = formatDay(date)
              return (
                <button
                  className={`planner-week-grid__day${dateKey === todayKey ? ' is-today' : ''}`}
                  key={dateKey}
                  type="button"
                  aria-label={`${day.weekday}, ${dateKey}`}
                  aria-pressed={activeDate === dateKey}
                  onClick={() => onSelectDate(dateKey)}
                >
                  <span>{day.weekday}</span>
                  <time dateTime={dateKey}>{day.day}</time>
                </button>
              )
            })}
          </div>
          <div className="planner-week-grid__body">
            <div className="planner-week-grid__axis" aria-hidden="true">
              {Array.from({ length: 16 }, (_, index) => {
                const hour = index + 7
                return (
                  <time
                    key={hour}
                    className="planner-week-grid__hour"
                    style={{ top: `${index * HOUR_HEIGHT}px` }}
                    dateTime={`${String(hour).padStart(2, '0')}:00`}
                  >
                    {String(hour).padStart(2, '0')}:00
                  </time>
                )
              })}
            </div>
            {days.map((date) => {
              const dateKey = toDateKey(date)
              const dayEvents = events.filter((item) => item.date === dateKey)
              const showDay = activeDate === dateKey
              return (
                <div
                  className={`planner-week-grid__track${dateKey === todayKey ? ' is-today' : ''}${showDay ? ' is-active' : ''}`}
                  key={dateKey}
                  role="group"
                  aria-label={`${formatDay(date).weekday} ${dateKey}`}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => dropEvent(event, dateKey)}
                >
                  {dateKey === todayKey && nowMinutes >= DAY_START && nowMinutes <= DAY_END && (
                    <div className="planner-now-line" style={{ top: `${nowTop}px` }} aria-label="Current time">
                      <span>NOW</span>
                    </div>
                  )}
                  {dayEvents.map((item) => (
                    <div
                      className="planner-week-grid__event-position"
                      key={item.id}
                      style={getEventStyle(item)}
                    >
                      {item.type === 'exam'
                        ? <ExamBlock event={item} today={todayKey} />
                        : item.type === 'study'
                          ? <StudyBlock
                              event={item}
                              onKeyDown={handleKeyboardMove}
                              onDragStart={startDrag}
                              onDelete={onDeleteEvent}
                            />
                          : <article className="planner-event planner-event--standard">
                              <span className="planner-event__title">{item.title}</span>
                              <time className="planner-event__time" dateTime={`${item.date}T${item.time}`}>
                                {item.time}
                              </time>
                              {item.provider !== 'google' && (
                                <button
                                  className="planner-event__delete"
                                  type="button"
                                  aria-label={`Delete calendar event: ${item.title}`}
                                  onClick={() => onDeleteEvent(item)}
                                >
                                  <span aria-hidden="true">×</span>
                                </button>
                              )}
                            </article>}
                    </div>
                  ))}
                  {dayEvents.length === 0 && (
                    <span className="planner-week-grid__drop-hint">Drop a study block here</span>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <p className="planner-calendar__hint">
        Drag study blocks to reschedule. Focus a block and use arrow keys to move it.
      </p>
    </section>
  )
}
