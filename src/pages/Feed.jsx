import { useMemo, useState } from 'react'
import SectionPage from '@/components/shell/SectionPage'
import FeedCard from '@/components/feed/FeedCard'
import FilterPills from '@/components/feed/FilterPills'
import EmptyState from '@/components/ui/EmptyState'
import { feedMockData } from '@/lib/mockData'

export default function Feed({ loading = false, error = null, onRetry }) {
  const [filter, setFilter] = useState('all')
  const items = useMemo(
    () => filter === 'all' ? feedMockData : feedMockData.filter((item) => item.type === filter),
    [filter],
  )

  return (
    <SectionPage title="Feed" description="A quieter feed, tuned to you." loading={loading} error={error} onRetry={onRetry}>
      <div className="feed-page">
        <FilterPills value={filter} onChange={setFilter} />
        {items.length > 0
          ? <div className="feed-list">{items.map((item) => <FeedCard key={item.id} item={item} />)}</div>
          : <EmptyState title="Nothing in this corner yet" description="Try another filter to see what’s new." />}
      </div>
    </SectionPage>
  )
}
