import { ArrowUpRight, CalendarDays, CheckSquare, Link as LinkIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

const sourceIcons = {
  Calendar: CalendarDays,
  'Today’s plan': CalendarDays,
  Routines: CheckSquare,
}

export default function SourceChip({ source }) {
  const label = source.label ?? source.title ?? 'Source'
  const href = source.href ?? source.url
  const Icon = sourceIcons[label] ?? LinkIcon
  const content = (
    <>
      <Icon size={13} aria-hidden="true" />
      <span>{label}</span>
      <ArrowUpRight size={11} aria-hidden="true" />
    </>
  )

  if (source.to) {
    return <Link className="chat-source" to={source.to}>{content}</Link>
  }

  return <a className="chat-source" href={href} target="_blank" rel="noreferrer">{content}</a>
}
