import { useEffect, useMemo, useState } from 'react'
import SectionPage from '@/components/shell/SectionPage'
import FeedCard from '@/components/feed/FeedCard'
import FilterPills from '@/components/feed/FilterPills'
import Button from '@/components/ui/Button'
import EmptyState from '@/components/ui/EmptyState'
import { getFeed } from '@/services/feed'

const providerLabels = {
  football: 'Football scores',
  anilist: 'AniList releases',
  youtube: 'YouTube picks',
}

export default function Feed() {
  const [filter, setFilter] = useState('all')
  const [allItems, setAllItems] = useState([])
  const [providerErrors, setProviderErrors] = useState([])
  const [error, setError] = useState(null)
  const [retry, setRetry] = useState(0)
  const [completedRetry, setCompletedRetry] = useState(-1)
  const loading = completedRetry !== retry

  useEffect(() => {
    let active = true
    getFeed()
      .then((result) => {
        if (!active) return
        setAllItems(result.items)
        setProviderErrors(result.errors)
      })
      .catch((loadError) => {
        if (active) setError(loadError)
      })
      .finally(() => {
        if (active) setCompletedRetry(retry)
      })
    return () => {
      active = false
    }
  }, [retry])

  const items = useMemo(
    () => filter === 'all' ? allItems : allItems.filter((item) => item.type === filter),
    [filter, allItems],
  )

  function retryLoad() {
    setError(null)
    setRetry((current) => current + 1)
  }

  return (
    <SectionPage
      title="Feed"
      description="Scores, releases, and picks from connected sources."
      loading={loading}
      error={error}
      onRetry={retryLoad}
    >
      <div className="feed-page">
        {providerErrors.length > 0 && (
          <ul className="feed-page__errors" aria-label="Unavailable feed sources">
            {providerErrors.map((providerError) => (
              <li key={providerError.provider}>
                {providerLabels[providerError.provider] ?? providerError.provider}: {providerError.message}
              </li>
            ))}
          </ul>
        )}
        {providerErrors.length > 0 && (
          <Button variant="ghost" onClick={retryLoad}>Try sources again</Button>
        )}
        <FilterPills value={filter} onChange={setFilter} />
        {items.length > 0
          ? <div className="feed-list">{items.map((item) => <FeedCard key={item.id} item={item} />)}</div>
          : <EmptyState
              title={providerErrors.length ? 'No live items are available' : 'Nothing new in this filter'}
              description={providerErrors.length
                ? 'Check the source status in Integrations, then try again.'
                : 'Try another filter or check back later.'}
            />}
      </div>
    </SectionPage>
  )
}
