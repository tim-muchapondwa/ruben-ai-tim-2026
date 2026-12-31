import { Play } from 'lucide-react'

export default function VideoCard({ video }) {
  return (
    <article className="media-video-card">
      <div className="media-video-card__art">
        {video.thumbnail && <img src={video.thumbnail} alt="" loading="lazy" />}
        <span>{video.category}</span>
        <a
          className="media-video-card__play"
          href={video.url}
          target="_blank"
          rel="noreferrer"
          aria-label={`Watch ${video.title} on YouTube`}
        >
          <Play size={16} fill="currentColor" aria-hidden="true" />
        </a>
        <time>{video.duration || 'VIDEO'}</time>
      </div>
      <div className="media-video-card__body">
        <p>{video.channel}</p>
        <h3>{video.title}</h3>
      </div>
    </article>
  )
}
