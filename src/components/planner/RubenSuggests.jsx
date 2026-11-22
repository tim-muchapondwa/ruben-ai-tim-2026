import { useState } from 'react'
import { Check, Lightbulb, X } from 'lucide-react'
import Button from '@/components/ui/Button'
import GlassPanel from '@/components/ui/GlassPanel'
import { formatPlannerTime } from './plannerUtils'

export default function RubenSuggests({ suggestion, onAccept, onDismiss }) {
  const [notice, setNotice] = useState('')
  if (!suggestion) return null

  async function accept() {
    const saved = await onAccept(suggestion)
    if (saved) setNotice('Study block added to your week.')
  }

  function dismiss() {
    onDismiss(suggestion.id)
    setNotice('Suggestion dismissed.')
  }

  return (
    <GlassPanel as="section" tier={1} className="planner-suggests" aria-labelledby="planner-suggests-title">
      <div className="planner-suggests__icon" aria-hidden="true"><Lightbulb size={16} /></div>
      <div className="planner-suggests__content">
        <span className="planner-eyebrow">A GENTLE NUDGE</span>
        <h2 id="planner-suggests-title">Ruben suggests</h2>
        <p>{suggestion.title}</p>
        <p className="planner-suggests__description">{suggestion.description}</p>
        <p className="planner-suggests__time">
          {new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
            .format(new Date(`${suggestion.date}T12:00:00`))}
          <span aria-hidden="true"> · </span>
          {formatPlannerTime(suggestion.time)}
          <span aria-hidden="true"> · </span>
          <span className="numeric">{suggestion.duration} min</span>
        </p>
        <div className="planner-suggests__actions">
          <Button onClick={accept}><Check size={14} aria-hidden="true" /> Accept</Button>
          <Button variant="ghost" onClick={dismiss}><X size={14} aria-hidden="true" /> Dismiss</Button>
        </div>
        <span className="sr-only" role="status" aria-live="polite">{notice}</span>
      </div>
    </GlassPanel>
  )
}
