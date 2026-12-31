import { Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from '@/components/ui/Button'
import GlassPanel from '@/components/ui/GlassPanel'
import EmptyState from '@/components/ui/EmptyState'

function formatTime(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export default function NowPlaying({ playback, onControl, busy = false, error = '' }) {
  const track = playback?.track
  const elapsed = track?.elapsed ?? 0
  const duration = track?.duration ?? 0
  const progress = duration ? Math.min(100, (elapsed / duration) * 100) : 0

  if (error) {
    return (
      <GlassPanel tier={1} className="media-now-playing media-now-playing--empty">
        <EmptyState title="Spotify couldn’t load" description={error} />
      </GlassPanel>
    )
  }
  if (!playback?.connected) {
    return (
      <GlassPanel tier={1} className="media-now-playing media-now-playing--empty">
        <EmptyState
          title="Spotify isn’t connected"
          description="Connect Spotify to see what’s playing and control playback."
          action={<Link to="/integrations">Open Integrations</Link>}
        />
      </GlassPanel>
    )
  }
  if (!track) {
    return (
      <GlassPanel tier={1} className="media-now-playing media-now-playing--empty">
        <EmptyState title="Nothing is playing" description="Start playback on a Spotify device to see it here." />
      </GlassPanel>
    )
  }

  return (
    <GlassPanel tier={1} className="media-now-playing">
      <div className="media-artwork" aria-label="Album artwork" role="img">
        {track.artwork
          ? <img src={track.artwork} alt="" />
          : <>
              <span aria-hidden="true" />
              <span aria-hidden="true" />
              <span aria-hidden="true" />
            </>}
      </div>
      <div className="media-now-playing__content">
        <span className="media-eyebrow">NOW PLAYING · SPOTIFY</span>
        <h2>{track.title}</h2>
        <p>{track.artist} <span>·</span> {track.album}</p>
        <div className="media-progress">
          <div
            className="media-progress__bar"
            role="progressbar"
            aria-label="Track progress"
            aria-valuemin="0"
            aria-valuemax={duration}
            aria-valuenow={elapsed}
            style={{ '--media-progress': `${progress}%` }}
          />
          <div className="media-progress__times">
            <time className="mono-number">{formatTime(elapsed)}</time>
            <time className="mono-number">{formatTime(duration)}</time>
          </div>
        </div>
        <div className="media-controls" aria-label="Spotify playback controls">
          <Button variant="icon" aria-label="Previous track" disabled={busy} onClick={() => onControl('previous')}><SkipBack size={16} /></Button>
          <Button
            variant="primary"
            aria-label={playback.playing ? 'Pause' : 'Play'}
            disabled={busy}
            onClick={() => onControl(playback.playing ? 'pause' : 'play')}
          >
            {playback.playing ? <Pause size={17} /> : <Play size={17} />}
          </Button>
          <Button variant="icon" aria-label="Next track" disabled={busy} onClick={() => onControl('next')}><SkipForward size={16} /></Button>
        </div>
      </div>
    </GlassPanel>
  )
}
