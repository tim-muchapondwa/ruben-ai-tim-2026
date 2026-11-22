import { useState } from 'react'
import { Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import Button from '@/components/ui/Button'
import GlassPanel from '@/components/ui/GlassPanel'

function formatTime(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export default function NowPlaying({ track }) {
  const [playing, setPlaying] = useState(false)
  const [elapsed, setElapsed] = useState(track.elapsed)
  const progress = (elapsed / track.duration) * 100

  function skip(amount) {
    setElapsed((current) => Math.max(0, Math.min(track.duration, current + amount)))
  }

  return (
    <GlassPanel tier={1} className="media-now-playing">
      <div className="media-artwork" aria-label="Abstract grayscale album artwork" role="img">
        <span aria-hidden="true" />
        <span aria-hidden="true" />
        <span aria-hidden="true" />
      </div>
      <div className="media-now-playing__content">
        <span className="media-eyebrow">NOW PLAYING · MOCK PLAYER</span>
        <h2>{track.title}</h2>
        <p>{track.artist} <span>·</span> {track.album}</p>
        <div className="media-progress">
          <input
            aria-label="Track position"
            type="range"
            min="0"
            max={track.duration}
            value={elapsed}
            style={{ '--media-progress': `${progress}%` }}
            onChange={(event) => setElapsed(Number(event.target.value))}
          />
          <div className="media-progress__times">
            <time className="mono-number">{formatTime(elapsed)}</time>
            <time className="mono-number">{formatTime(track.duration)}</time>
          </div>
        </div>
        <div className="media-controls" aria-label="Mock playback controls">
          <Button variant="icon" aria-label="Back 15 seconds" onClick={() => skip(-15)}><SkipBack size={16} /></Button>
          <Button variant="primary" aria-label={playing ? 'Pause' : 'Play'} onClick={() => setPlaying((current) => !current)}>
            {playing ? <Pause size={17} /> : <Play size={17} />}
          </Button>
          <Button variant="icon" aria-label="Forward 15 seconds" onClick={() => skip(15)}><SkipForward size={16} /></Button>
        </div>
      </div>
    </GlassPanel>
  )
}
