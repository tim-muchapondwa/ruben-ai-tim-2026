import ChatBubble from './ChatBubble'
import CalendarConfirmation from './CalendarConfirmation'
import TraceCard from './TraceCard'
import SourceChip from './SourceChip'

export default function ChatMessage({ message, streaming = false, onResolveConfirmation }) {
  const isUser = message.role === 'user'

  return (
    <article className={`chat-message chat-message--${message.role}`}>
      {!isUser && message.traces?.map((trace) => (
        <TraceCard key={trace.id} trace={trace} />
      ))}
      {message.content && <ChatBubble content={message.content} streaming={streaming} />}
      {!isUser && message.confirmations?.map((confirmation) => (
        <CalendarConfirmation
          key={confirmation.id}
          confirmation={confirmation}
          onResolve={onResolveConfirmation}
        />
      ))}
      {!isUser && Boolean(message.sources?.length) && (
        <ul className="chat-message__sources" aria-label="Sources">
          {message.sources.map((source) => (
            <li key={source.id ?? source.label}><SourceChip source={source} /></li>
          ))}
        </ul>
      )}
    </article>
  )
}
