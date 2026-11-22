import GlassPanel from '@/components/ui/GlassPanel'
import Pill from '@/components/ui/Pill'

export default function TopicCard({ topic }) {
  return (
    <GlassPanel tier={1} className="learn-topic">
      <span className="learn-eyebrow">{topic.category}</span>
      <h2>{topic.title}</h2>
      <p>{topic.summary}</p>
      <Pill variant="neutral">{topic.readTime} READ</Pill>
    </GlassPanel>
  )
}
