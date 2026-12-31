import { ArrowUpRight, BookOpen, Clapperboard, Trophy } from 'lucide-react'
import MatchTile from './MatchTile'

const icons = {
  sports: Trophy,
  learning: BookOpen,
  culture: Clapperboard,
}

export default function FeedCard({ item }) {
  const Icon = icons[item.type] ?? BookOpen

  return (
    <article className="feed-card">
      <div className="feed-card__eyebrow">
        <Icon size={15} aria-hidden="true" />
        <span>{item.type}</span>
        {item.live && <span className="feed-card__live-label">LIVE NOW</span>}
      </div>
      {item.type === 'sports'
        ? <MatchTile item={item} />
        : (
          <>
            <h2>
              {item.url
                ? <a className="feed-card__link" href={item.url} target="_blank" rel="noreferrer">{item.title}</a>
                : item.title}
            </h2>
            <p className="feed-card__detail">{item.detail}</p>
          </>
        )}
      <p className="feed-card__reason">
        <ArrowUpRight size={13} aria-hidden="true" />
        Why you’re seeing this: {item.reason}
      </p>
    </article>
  )
}
