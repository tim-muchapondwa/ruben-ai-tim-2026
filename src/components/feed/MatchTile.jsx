import { useEffect, useState } from 'react'
import { Radio } from 'lucide-react'

export default function MatchTile({ item }) {
  const [minute, setMinute] = useState(item.minute)

  useEffect(() => {
    if (!item.live) return undefined
    const timer = window.setInterval(() => setMinute((current) => Math.min(90, current + 1)), 60_000)
    return () => window.clearInterval(timer)
  }, [item.live])

  return (
    <div className="match-tile">
      <div className="match-tile__heading">
        <span className="match-tile__teams">{item.title}</span>
        <span className="match-tile__score" aria-label={`Score ${item.score}`}>{item.score}</span>
      </div>
      <div className="match-tile__meta">
        <span>{item.detail}</span>
        {item.live && (
          <span className="match-tile__live">
            <Radio size={13} aria-hidden="true" />
            <span className="match-tile__minute">{minute}&apos;</span>
            <span>LIVE</span>
          </span>
        )}
      </div>
    </div>
  )
}
