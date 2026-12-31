import { useEffect, useState } from 'react'
import Orb from '@/components/orb/Orb'
import { DailyBriefing, HomeLoading, RoutineRings } from '@/components/home/HomeSections'
import Button from '@/components/ui/Button'
import TodayTimeline from '@/components/home/TodayTimeline'
import { useEvents } from '@/hooks/useEvents'
import { useBriefing } from '@/hooks/useBriefing'
import { getNextEvent, mockData } from '@/lib/mockData'
import { requestBriefing } from '@/services/briefings'

function formatDay(date) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(date)
}

export default function Home({ loading = false, data = mockData, now: providedNow }) {
  const [currentTime, setCurrentTime] = useState(() => providedNow ?? new Date())
  const [briefingKind, setBriefingKind] = useState(() => (
    (providedNow ?? new Date()).getHours() < 12 ? 'morning' : 'evening'
  ))
  const [briefingAction, setBriefingAction] = useState({
    loading: false,
    error: '',
    message: '',
  })
  const { events: calendarEvents, googleConnected, error: calendarError } = useEvents()
  const { briefing: generatedBriefing, error: briefingError } = useBriefing()

  useEffect(() => {
    if (providedNow) return undefined

    const timer = window.setInterval(() => setCurrentTime(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [providedNow])

  const now = providedNow ?? currentTime
  async function handleGenerateBriefing() {
    setBriefingAction({ loading: true, error: '', message: '' })
    try {
      await requestBriefing(briefingKind)
      setBriefingAction({
        loading: false,
        error: '',
        message: `${briefingKind === 'morning' ? 'Morning briefing' : 'Evening review'} generated.`,
      })
    } catch (error) {
      setBriefingAction({
        loading: false,
        error: error.message || 'The briefing could not be generated.',
        message: '',
      })
    }
  }

  if (loading) {
    return (
      <section className="home-page" aria-label="Today">
        <HomeLoading />
      </section>
    )
  }

  const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const savedEvents = calendarEvents.filter((event) => !event.deleted && event.date === day)
  const sourceEvents = googleConnected
    ? savedEvents
    : [...(data.events ?? []), ...savedEvents]
  const events = sourceEvents
    .sort((left, right) => left.time.localeCompare(right.time))
    .map((event) => ({
      ...event,
      duration: typeof event.duration === 'number' ? `${event.duration} min` : event.duration,
    }))
  const routines = data.routines ?? []
  const nextEvent = getNextEvent(now, events)

  return (
    <section className="home-page" aria-labelledby="home-title">
      <header className="home-page__header">
        <div>
          <span className="home-page__eyebrow">YOUR DAY, AT A GLANCE</span>
          <h1 id="home-title">Today</h1>
        </div>
        <time dateTime={day} className="home-page__date">{formatDay(now)}</time>
      </header>

      <div className="home-grid">
        <div className="home-column home-column--assistant">
          <div className="home-assistant">
            <Orb size={160} showDevControls={false} statusVisuallyHidden />
            <p className="home-next-up">
              <span>NEXT UP</span>
              <span aria-hidden="true">·</span>
              {nextEvent ? (
                <>
                  <time dateTime={`${day}T${nextEvent.time}`}>{nextEvent.time}</time>
                  <span aria-hidden="true">·</span>
                  <span>{nextEvent.title}</span>
                </>
              ) : (
                <span>Nothing else planned</span>
              )}
            </p>
          </div>
          <div className="home-briefing-controls">
            <label className="home-briefing-controls__field" htmlFor="home-briefing-kind">
              <span>BRIEFING TYPE</span>
              <select
                id="home-briefing-kind"
                value={briefingKind}
                onChange={(event) => setBriefingKind(event.target.value)}
              >
                <option value="morning">Morning briefing</option>
                <option value="evening">Evening review</option>
              </select>
            </label>
            <Button
              className="home-briefing-controls__button"
              onClick={handleGenerateBriefing}
              disabled={briefingAction.loading}
              aria-busy={briefingAction.loading}
            >
              {briefingAction.loading ? 'Generating…' : 'Generate my briefing'}
            </Button>
            {briefingAction.message && (
              <p className="home-briefing-action-status" role="status" aria-live="polite">
                {briefingAction.message}
              </p>
            )}
            {briefingAction.error && (
              <p className="home-briefing-action-status home-briefing-action-status--error" role="alert">
                {briefingAction.error}
              </p>
            )}
          </div>
          <DailyBriefing briefing={generatedBriefing ?? data.briefing} />
        </div>

        <TodayTimeline events={events} now={now} />

        <RoutineRings routines={routines} />
      </div>
      {calendarError && (
        <p className="home-calendar-error" role="alert">
          Couldn’t load calendar events: {calendarError}
        </p>
      )}
      {briefingError && (
        <p className="home-calendar-error" role="alert">
          Couldn’t load your briefing: {briefingError}
        </p>
      )}
    </section>
  )
}
