import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import Button from '@/components/ui/Button'
import GlassPanel from '@/components/ui/GlassPanel'
import Skeleton from '@/components/ui/Skeleton'
import RubenSuggests from '@/components/planner/RubenSuggests'
import TaskList from '@/components/planner/TaskList'
import WeekGrid from '@/components/planner/WeekGrid'
import { getPlannerMockData } from '@/lib/mockData'
import { addDays, getWeekDays, getWeekStart, toDateKey } from '@/components/planner/plannerUtils'
import { useTasks } from '@/hooks/useTasks'
import { useEvents } from '@/hooks/useEvents'

const initialPlannerData = getPlannerMockData()

function formatWeekRange(weekStart) {
  const days = getWeekDays(weekStart)
  const formatter = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
  return `${formatter.format(days[0])} — ${formatter.format(days[6])}`
}

function PlannerLoading() {
  return (
    <div className="planner-loading" role="status" aria-label="Loading planner" aria-busy="true">
      <GlassPanel tier={1} className="planner-loading__calendar">
        <Skeleton height="3rem" />
        <Skeleton height="40rem" />
      </GlassPanel>
      <div className="planner-loading__sidebar">
        <GlassPanel tier={1}><Skeleton height="10rem" /></GlassPanel>
        <GlassPanel tier={1}><Skeleton height="12rem" /></GlassPanel>
      </div>
    </div>
  )
}

export default function Planner({ loading = false, data = initialPlannerData, now: providedNow }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    tasks,
    exams,
    tasksLoading,
    examsLoading,
    tasksError,
    examsError,
    addTask,
    toggleTask,
    deleteTask,
    retry,
  } = useTasks()
  const {
    events: savedEvents,
    error: eventsError,
    saveEvent: persistEvent,
    deleteEvent: persistEventDelete,
  } = useEvents()
  const [currentTime, setCurrentTime] = useState(() => providedNow ?? new Date())
  const [weekStart, setWeekStart] = useState(() => getWeekStart(providedNow ?? new Date()))
  const [activeDate, setActiveDate] = useState(() => toDateKey(getWeekStart(providedNow ?? new Date())))
  const [suggestion, setSuggestion] = useState(data.suggestion ?? null)
  const [announcement, setAnnouncement] = useState('')
  const quickAdd = searchParams.get('quickAdd') === '1'
  const now = providedNow ?? currentTime
  const weekMockData = useMemo(() => {
    const initialWeek = getWeekStart(providedNow ?? new Date())
    return weekStart.getTime() === initialWeek.getTime()
      ? data
      : getPlannerMockData(weekStart)
  }, [data, providedNow, weekStart])
  const weekEvents = useMemo(() => {
    const visibleWeekKeys = getWeekDays(weekStart).map(toDateKey)
    const mockEvents = (weekMockData.events ?? []).filter((event) => event.type !== 'exam')
    const overrides = new Map(savedEvents.map((event) => [event.sourceId, event]))
    const merged = new Map()
    mockEvents.forEach((event) => {
      const saved = overrides.get(event.id)
      if (saved?.deleted) return
      merged.set(event.id, saved ? { ...event, ...saved, id: event.id } : event)
    })
    savedEvents.forEach((event) => {
      if (event.deleted || merged.has(event.sourceId)) return
      merged.set(event.sourceId, { ...event, id: event.sourceId })
    })
    return [
      ...[...merged.values()].filter((event) => visibleWeekKeys.includes(event.date)),
      ...exams.filter((exam) => visibleWeekKeys.includes(exam.date)),
    ]
  }, [exams, savedEvents, weekMockData, weekStart])

  useEffect(() => {
    if (providedNow) return undefined

    const timer = window.setInterval(() => setCurrentTime(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [providedNow])

  function changeWeek(offset) {
    const nextWeek = addDays(weekStart, offset * 7)
    const nextData = getPlannerMockData(nextWeek)
    const selectedDay = Math.max(0, Math.min(6, Math.round(
      (new Date(`${activeDate}T12:00:00`) - weekStart) / 86_400_000,
    )))
    setWeekStart(nextWeek)
    setActiveDate(toDateKey(addDays(nextWeek, selectedDay)))
    setSuggestion(nextData.suggestion)
  }

  async function moveEvent(id, date, time) {
    const event = weekEvents.find((item) => item.id === id)
    if (!event) return
    if (await persistEvent({ ...event, date, time })) {
      setActiveDate(date)
      setAnnouncement(`Study block moved to ${date} at ${time}.`)
    }
  }

  async function acceptSuggestion(item) {
    const event = {
      id: crypto.randomUUID(),
      type: 'study',
      date: item.date,
      time: item.time,
      duration: item.duration,
      title: 'Suggested study block',
      detail: 'Added by Ruben',
    }
    if (!(await persistEvent(event))) return
    setActiveDate(item.date)
    setSuggestion(null)
    setAnnouncement('Ruben’s study block was added to your calendar.')
    return true
  }

  async function removeEvent(event) {
    if (await persistEventDelete(event)) {
      setAnnouncement(`${event.title} was removed from your calendar.`)
    }
  }

  function dismissSuggestion() {
    setSuggestion(null)
    setAnnouncement('Ruben’s suggestion dismissed.')
  }

  function closeQuickAdd() {
    setSearchParams({}, { replace: true })
  }

  if (loading) {
    return (
      <section className="planner-page" aria-label="Planner">
        <PlannerLoading />
      </section>
    )
  }

  return (
    <section className="planner-page" aria-labelledby="planner-title">
      <header className="planner-page__header">
        <div>
          <span className="planner-eyebrow">MAKE ROOM FOR WHAT MATTERS</span>
          <h1 id="planner-title">Planner</h1>
          <p>One week at a time, at your pace.</p>
        </div>
        <div className="planner-week-controls" aria-label="Calendar week">
          <Button
            variant="icon"
            aria-label="Previous week"
            onClick={() => changeWeek(-1)}
          >
            <ChevronLeft size={17} aria-hidden="true" />
          </Button>
          <span className="planner-week-controls__range">{formatWeekRange(weekStart)}</span>
          <Button
            variant="icon"
            aria-label="Next week"
            onClick={() => changeWeek(1)}
          >
            <ChevronRight size={17} aria-hidden="true" />
          </Button>
        </div>
      </header>

      <div className="planner-content">
        <WeekGrid
          weekStart={weekStart}
          activeDate={activeDate}
          now={now}
          events={weekEvents}
          onSelectDate={setActiveDate}
          onMoveEvent={moveEvent}
          onDeleteEvent={removeEvent}
        />
        <aside className="planner-sidebar" aria-label="Tasks and suggestions">
          <TaskList
            key={quickAdd ? 'quick-add' : 'standard'}
            tasks={tasks}
            loading={tasksLoading}
            error={tasksError}
            onAddTask={addTask}
            onToggleTask={toggleTask}
            onDeleteTask={deleteTask}
            onRetry={retry}
            quickAdd={quickAdd}
            onQuickAddClose={closeQuickAdd}
          />
          <RubenSuggests
            suggestion={suggestion}
            onAccept={acceptSuggestion}
            onDismiss={dismissSuggestion}
          />
        </aside>
      </div>
      {examsLoading && (
        <p className="planner-data-status" role="status">Loading your exam timetable…</p>
      )}
      {examsError && (
        <p className="planner-data-status planner-data-status--error" role="alert">
          Couldn’t load your exam timetable: {examsError}
          <Button variant="ghost" onClick={retry}>Retry</Button>
        </p>
      )}
      {eventsError && (
        <p className="planner-data-status planner-data-status--error" role="alert">
          Couldn’t save or load your calendar events: {eventsError}
        </p>
      )}
      <span className="sr-only" role="status" aria-live="polite">{announcement}</span>
    </section>
  )
}
