import { useRef } from 'react'
import { toDateKey } from './plannerUtils'

function getDayLabel(date) {
  return {
    weekday: new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(date),
    day: new Intl.DateTimeFormat(undefined, { day: 'numeric' }).format(date),
  }
}

export default function DayStrip({ days, todayKey, activeDate, onSelectDate }) {
  const swipeStartRef = useRef(null)
  const suppressClickRef = useRef(false)

  return (
    <div
      className="planner-day-strip"
      role="group"
      aria-label="Choose a day. Swipe left or right to change day."
      onPointerDown={(event) => {
        swipeStartRef.current = event.clientX
      }}
      onPointerUp={(event) => {
        if (swipeStartRef.current === null) return
        const startX = swipeStartRef.current
        swipeStartRef.current = null
        const distance = event.clientX - startX
        if (Math.abs(distance) < 50) return
        suppressClickRef.current = true
        window.setTimeout(() => { suppressClickRef.current = false }, 400)

        const index = days.findIndex((date) => toDateKey(date) === activeDate)
        const nextIndex = Math.max(0, Math.min(days.length - 1, index + (distance < 0 ? 1 : -1)))
        if (nextIndex !== index) onSelectDate(toDateKey(days[nextIndex]))
      }}
      onPointerCancel={() => { swipeStartRef.current = null }}
      onKeyDown={(event) => {
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
        event.preventDefault()
        const index = days.findIndex((date) => toDateKey(date) === activeDate)
        const nextIndex = Math.max(0, Math.min(days.length - 1, index + (event.key === 'ArrowRight' ? 1 : -1)))
        if (nextIndex !== index) {
          onSelectDate(toDateKey(days[nextIndex]))
          event.currentTarget.querySelectorAll('button')[nextIndex]?.focus()
        }
      }}
    >
      {days.map((date) => {
        const dateKey = toDateKey(date)
        const day = getDayLabel(date)
        return (
          <button
            className={`planner-day-strip__day${activeDate === dateKey ? ' is-selected' : ''}${dateKey === todayKey ? ' is-today' : ''}`}
            key={dateKey}
            type="button"
            aria-pressed={activeDate === dateKey}
            onClick={(event) => {
              if (suppressClickRef.current) {
                event.preventDefault()
                event.stopPropagation()
                suppressClickRef.current = false
                return
              }
              onSelectDate(dateKey)
            }}
          >
            <span>{day.weekday}</span>
            <time dateTime={dateKey}>{day.day}</time>
          </button>
        )
      })}
    </div>
  )
}
