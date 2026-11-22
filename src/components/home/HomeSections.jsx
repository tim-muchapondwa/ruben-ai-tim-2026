import { Check, ChevronDown, Clock3 } from 'lucide-react'
import EmptyState from '@/components/ui/EmptyState'
import GlassPanel from '@/components/ui/GlassPanel'
import Skeleton from '@/components/ui/Skeleton'

export function DailyBriefing({ briefing }) {
  if (!briefing) {
    return (
      <GlassPanel tier={1} className="home-briefing">
        <EmptyState
          className="home-empty"
          title="Briefing not ready"
          description="Your daily briefing will appear here."
        />
      </GlassPanel>
    )
  }

  return (
    <GlassPanel as="details" tier={1} className="home-briefing">
      <summary className="home-briefing__summary">
        <span className="home-section-heading">
          <span className="home-section-heading__eyebrow">DAILY BRIEFING</span>
          <span className="home-section-heading__title">{briefing.summary}</span>
        </span>
        <ChevronDown className="home-briefing__chevron" size={18} aria-hidden="true" />
      </summary>
      <ul className="home-briefing__highlights">
        {briefing.highlights.map((highlight) => (
          <li key={highlight}>{highlight}</li>
        ))}
      </ul>
    </GlassPanel>
  )
}

function RoutineRing({ routine }) {
  const radius = 19
  const circumference = 2 * Math.PI * radius
  const progress = routine.completed / routine.total

  return (
    <li className="home-routines__item">
      <div
        className="home-routines__ring"
        role="img"
        aria-label={`${routine.label}: ${routine.completed} of ${routine.total} complete`}
      >
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <circle className="home-routines__ring-track" cx="24" cy="24" r={radius} />
          <circle
            className="home-routines__ring-progress"
            cx="24"
            cy="24"
            r={radius}
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
          />
        </svg>
        <span className="home-routines__count">{routine.completed}/{routine.total}</span>
      </div>
      <span className="home-routines__label">{routine.label}</span>
    </li>
  )
}

export function RoutineRings({ routines }) {
  return (
    <GlassPanel as="section" tier={1} className="home-routines" aria-labelledby="home-routines-title">
      <header className="home-panel-heading">
        <div>
          <span className="home-section-heading__eyebrow">SMALL, STEADY WINS</span>
          <h2 id="home-routines-title" className="home-section-heading__title">Routines</h2>
        </div>
        <Check size={18} aria-hidden="true" />
      </header>
      {routines.length === 0 ? (
        <EmptyState
          className="home-empty"
          icon={<Clock3 size={20} />}
          title="Start with one"
          description="Your routine progress will show up here."
        />
      ) : (
        <ul className="home-routines__list">
          {routines.map((routine) => <RoutineRing key={routine.id} routine={routine} />)}
        </ul>
      )}
    </GlassPanel>
  )
}

export function HomeLoading() {
  return (
    <div
      className="home-grid"
      role="status"
      aria-label="Loading today’s dashboard"
      aria-busy="true"
    >
      <div className="home-column home-column--assistant">
        <GlassPanel tier={1} className="home-loading home-loading--orb">
          <Skeleton width="160px" height="160px" className="home-loading__circle" />
          <Skeleton width="65%" height="1rem" />
        </GlassPanel>
        <GlassPanel tier={1} className="home-loading">
          <Skeleton width="45%" height="0.75rem" />
          <Skeleton height="1rem" />
        </GlassPanel>
      </div>
      <GlassPanel tier={1} className="home-loading home-loading--timeline">
        <Skeleton width="45%" height="1.25rem" />
        {[1, 2, 3, 4].map((item) => <Skeleton key={item} height="3.5rem" />)}
      </GlassPanel>
      <GlassPanel tier={1} className="home-loading home-loading--routines">
        <Skeleton width="55%" height="1.25rem" />
        <div className="home-loading__rings">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} width="3rem" height="3rem" className="home-loading__circle" />
          ))}
        </div>
      </GlassPanel>
    </div>
  )
}
