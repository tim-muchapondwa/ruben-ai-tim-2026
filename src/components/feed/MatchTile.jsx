import { Radio } from 'lucide-react'

export default function MatchTile({ item }) {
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
            <span className="match-tile__minute">
              {Number.isFinite(item.minute) ? `${item.minute}'` : item.status === 'PAUSED' ? 'PAUSED' : 'LIVE'}
            </span>
            <span>LIVE</span>
          </span>
        )}
      </div>
    </div>
  )
}
