import { useEffect, useState } from 'react'
import Orb from '@/components/orb/Orb'
import { DailyBriefing, HomeLoading, RoutineRings } from '@/components/home/HomeSections'
import TodayTimeline from '@/components/home/TodayTimeline'
import { getNextEvent, mockData } from '@/lib/mockData'

function formatDay(date) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(date)
}

export default function Home({ loading = false, data = mockData, now: providedNow }) {
  const [currentTime, setCurrentTime] = useState(() => providedNow ?? new Date())

  useEffect(() => {
    if (providedNow) return undefined

    const timer = window.setInterval(() => setCurrentTime(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [providedNow])

  const now = providedNow ?? currentTime

  if (loading) {
    return (
      <section className="home-page" aria-label="Today">
        <HomeLoading />
      </section>
    )
  }

  const events = data.events ?? []
  const routines = data.routines ?? []
  const nextEvent = getNextEvent(now, events)
  const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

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
          <DailyBriefing briefing={data.briefing} />
        </div>

        <TodayTimeline events={events} now={now} />

        <RoutineRings routines={routines} />
      </div>
    </section>
  )
}
