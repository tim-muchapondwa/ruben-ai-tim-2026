import { useState } from 'react'
import { BookOpenCheck, RotateCcw } from 'lucide-react'
import SectionPage from '@/components/shell/SectionPage'
import TopicCard from '@/components/learn/TopicCard'
import QuizCard from '@/components/learn/QuizCard'
import StreakGrid from '@/components/learn/StreakGrid'
import Button from '@/components/ui/Button'
import GlassPanel from '@/components/ui/GlassPanel'
import EmptyState from '@/components/ui/EmptyState'
import { learnMockData } from '@/lib/mockData'

export default function Learn({ loading = false, error = null, onRetry }) {
  const [due, setDue] = useState(learnMockData.dueCount)
  const [reviewed, setReviewed] = useState(false)

  return (
    <SectionPage title="Learn" description="Keep curiosity in your routine." loading={loading} error={error} onRetry={onRetry}>
      <div className="learn-page">
        <div className="learn-page__main">
          <TopicCard topic={learnMockData.topic} />
          <QuizCard quiz={learnMockData.quiz} />
        </div>
        <aside className="learn-page__side">
          <GlassPanel tier={1} className="learn-due">
            <BookOpenCheck size={18} aria-hidden="true" />
            <span className="learn-eyebrow">SPACED REPETITION</span>
            <strong className="learn-due__count mono-number">{due}</strong>
            <p>{due === 1 ? 'card is ready' : 'cards are ready'} to revisit today.</p>
            {due > 0 && (
              <Button variant="ghost" onClick={() => { setDue((count) => count - 1); setReviewed(true) }}>
                <RotateCcw size={14} aria-hidden="true" />
                Review one
              </Button>
            )}
            {reviewed && <span className="learn-due__saved" role="status">Progress saved for this session.</span>}
            {due === 0 && <EmptyState title="All caught up" description="Your next review will appear here." />}
          </GlassPanel>
          <GlassPanel tier={1} className="learn-streak-panel">
            <StreakGrid days={learnMockData.streak} />
          </GlassPanel>
        </aside>
      </div>
    </SectionPage>
  )
}
