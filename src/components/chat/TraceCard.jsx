import { useState } from 'react'
import { ChevronDown, ChevronRight, Wrench } from 'lucide-react'
import ChatText from './ChatText'

export default function TraceCard({ trace }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <section className="chat-trace" aria-label={`Tool activity: ${trace.title}`}>
      <button
        className="chat-trace__toggle"
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((open) => !open)}
      >
        <Wrench size={13} aria-hidden="true" />
        <span className="chat-trace__title">{trace.title}</span>
        <span className="chat-trace__result">{trace.result}</span>
        {expanded
          ? <ChevronDown size={14} aria-hidden="true" />
          : <ChevronRight size={14} aria-hidden="true" />}
      </button>
      {expanded && (
        <ul className="chat-trace__details">
          {trace.details.map((detail) => <li key={detail}><ChatText>{detail}</ChatText></li>)}
        </ul>
      )}
    </section>
  )
}
