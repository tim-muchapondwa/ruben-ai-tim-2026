import { Check, Play } from 'lucide-react'
import Button from '@/components/ui/Button'

export default function VideoCard({ video, saved, onSave }) {
  return (
    <article className="media-video-card">
      <div className={`media-video-card__art media-video-card__art--${video.id}`} aria-hidden="true">
        <span>{video.category}</span>
        <span className="media-video-card__play"><Play size={16} fill="currentColor" /></span>
        <time>{video.duration}</time>
      </div>
      <div className="media-video-card__body">
        <p>{video.channel}</p>
        <h3>{video.title}</h3>
        <Button variant="ghost" onClick={onSave} aria-pressed={saved}>
          {saved ? <Check size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
          {saved ? 'Saved for later' : 'Save for later'}
        </Button>
      </div>
    </article>
  )
}
