import { useEffect, useRef, useState } from 'react'
import Orb from '@/components/orb/Orb'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import { getInitialMessages, streamMessage } from '@/services/ruben'
import ChatMessage from '@/components/chat/ChatMessage'
import Composer from '@/components/chat/Composer'

function createId() {
  return crypto.randomUUID()
}

export default function Chat() {
  const [messages, setMessages] = useState(getInitialMessages)
  const [isStreaming, setIsStreaming] = useState(false)
  const [streamingMessageId, setStreamingMessageId] = useState(null)
  const [error, setError] = useState('')
  const controllerRef = useRef(null)
  const endOfMessagesRef = useRef(null)

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ block: 'end' })
  }, [messages])

  useEffect(() => () => controllerRef.current?.abort(), [])

  async function submitMessage(text) {
    const prompt = text.trim()
    if (!prompt || controllerRef.current) return

    const controller = new AbortController()
    const responseId = createId()
    controllerRef.current = controller
    setError('')
    setIsStreaming(true)
    setStreamingMessageId(responseId)
    setMessages((current) => [
      ...current,
      { id: createId(), role: 'user', content: prompt },
      { id: responseId, role: 'assistant', content: '', traces: [], sources: [] },
    ])

    try {
      for await (const event of streamMessage(prompt, { signal: controller.signal })) {
        setMessages((current) => current.map((message) => {
          if (message.id !== responseId) return message

          if (event.type === 'trace') {
            return { ...message, traces: [...message.traces, event.trace] }
          }
          if (event.type === 'sources') {
            return { ...message, sources: event.sources.map((source) => ({ ...source, id: createId() })) }
          }
          return { ...message, content: message.content + event.text }
        }))
      }
    } catch (streamError) {
      if (streamError.name !== 'AbortError') {
        setError(streamError.message || 'Ruben could not finish that reply. Please try again.')
      }
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null
        setIsStreaming(false)
        setStreamingMessageId(null)
      }
    }
  }

  return (
    <section className="chat-page" aria-labelledby="chat-title">
      <header className="chat-header">
        <div className="chat-header__identity">
          <Orb size={56} showDevControls={false} statusVisuallyHidden />
          <div>
            <h1 id="chat-title">Chat with Ruben</h1>
            <p>A little space to think things through.</p>
          </div>
        </div>
        <span className="chat-header__status">
          <span aria-hidden="true" />
          HERE WITH YOU
        </span>
      </header>

      <div className="chat-conversation" role="log" aria-label="Conversation with Ruben" aria-live="polite">
        {messages.length === 0 ? (
          <EmptyState
            title="A fresh conversation"
            description="Send a message or choose a prompt to get started."
          />
        ) : (
          messages.map((message) => (
            <ChatMessage
              key={message.id}
              message={message}
              streaming={isStreaming && message.id === streamingMessageId}
            />
          ))
        )}
        {error && (
          <ErrorState
            className="chat-error"
            title="Message interrupted"
            description={error}
          />
        )}
        <div ref={endOfMessagesRef} />
      </div>

      <Composer onSubmit={submitMessage} disabled={isStreaming} />
    </section>
  )
}
