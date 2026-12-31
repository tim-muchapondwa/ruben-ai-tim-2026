import { useEffect, useRef, useState } from 'react'
import Orb from '@/components/orb/Orb'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import { useTTS } from '@/hooks/useTTS'
import { resolveCalendarConfirmation } from '@/services/calendar'
import { streamMessage } from '@/services/ruben'
import ChatMessage from '@/components/chat/ChatMessage'
import Composer from '@/components/chat/Composer'
import { useOrbStore } from '@/store/orbStore'

function createId() {
  return crypto.randomUUID()
}

export default function Chat() {
  const [messages, setMessages] = useState([])
  const [conversationId] = useState(createId)
  const [isStreaming, setIsStreaming] = useState(false)
  const [streamingMessageId, setStreamingMessageId] = useState(null)
  const [error, setError] = useState('')
  const orbState = useOrbStore((store) => store.state)
  const setOrbState = useOrbStore((store) => store.setState)
  const { supported: speechOutputSupported, error: speechError, speak } = useTTS()
  const controllerRef = useRef(null)
  const confirmationRequestsRef = useRef(new Set())
  const endOfMessagesRef = useRef(null)

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ block: 'end' })
  }, [messages])

  useEffect(() => () => controllerRef.current?.abort(), [])

  useEffect(() => {
    if (isStreaming && orbState === 'idle') setOrbState('thinking')
  }, [isStreaming, orbState, setOrbState])

  async function submitMessage(text) {
    const prompt = text.trim()
    if (!prompt || controllerRef.current) return

    const controller = new AbortController()
    const responseId = createId()
    controllerRef.current = controller
    setError('')
    setIsStreaming(true)
    setStreamingMessageId(responseId)
    if (useOrbStore.getState().state !== 'muted') setOrbState('thinking')
    setMessages((current) => [
      ...current,
      { id: createId(), role: 'user', content: prompt },
      { id: responseId, role: 'assistant', content: '', traces: [], sources: [], confirmations: [] },
    ])

    let responseText = ''
    try {
      for await (const event of streamMessage(prompt, {
        signal: controller.signal,
        conversationId,
      })) {
        setMessages((current) => current.map((message) => {
          if (message.id !== responseId) return message

          if (event.type === 'trace') {
            const existingIndex = message.traces.findIndex((trace) => trace.id === event.trace.id)
            if (existingIndex < 0) {
              return { ...message, traces: [...message.traces, event.trace] }
            }
            return {
              ...message,
              traces: message.traces.map((trace, index) => (
                index === existingIndex ? event.trace : trace
              )),
            }
          }
          if (event.type === 'confirmation') {
            const existingIndex = message.confirmations.findIndex(
              (confirmation) => confirmation.id === event.confirmation.id,
            )
            if (existingIndex < 0) {
              return { ...message, confirmations: [...message.confirmations, event.confirmation] }
            }
            return {
              ...message,
              confirmations: message.confirmations.map((confirmation, index) => (
                index === existingIndex ? event.confirmation : confirmation
              )),
            }
          }
          if (event.type === 'sources') {
            const sources = [...message.sources]
            event.sources.forEach((source) => {
              const url = source.href ?? source.url
              if (!sources.some((current) => (current.href ?? current.url) === url)) {
                sources.push({ ...source, id: createId() })
              }
            })
            return { ...message, sources }
          }
          if (event.type === 'text') {
            responseText += event.text
            return { ...message, content: message.content + event.text }
          }
          return message
        }))
      }
      if (responseText.trim() && useOrbStore.getState().state !== 'muted' && speechOutputSupported) {
        speak(responseText)
      }
    } catch (streamError) {
      if (streamError.name !== 'AbortError') {
        setError(streamError.message || 'Ruben could not finish that reply. Please try again.')
        if (useOrbStore.getState().state !== 'muted') setOrbState('error')
      }
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null
        setIsStreaming(false)
        setStreamingMessageId(null)
        if (useOrbStore.getState().state === 'thinking') setOrbState('idle')
      }
    }
  }

  async function resolveEventConfirmation(confirmationId, decision) {
    if (confirmationRequestsRef.current.has(confirmationId)) return
    confirmationRequestsRef.current.add(confirmationId)
    setMessages((current) => current.map((message) => ({
      ...message,
      confirmations: message.confirmations?.map((confirmation) => (
        confirmation.id === confirmationId
          ? { ...confirmation, status: 'processing', error: '' }
          : confirmation
      )),
    })))

    try {
      const result = await resolveCalendarConfirmation(conversationId, confirmationId, decision)
      setMessages((current) => current.map((message) => ({
        ...message,
        confirmations: message.confirmations?.map((confirmation) => (
          confirmation.id === confirmationId
            ? { ...confirmation, ...result.event, status: result.status, error: '' }
            : confirmation
        )),
      })))
    } catch (resolveError) {
      setMessages((current) => current.map((message) => ({
        ...message,
        confirmations: message.confirmations?.map((confirmation) => (
          confirmation.id === confirmationId
            ? { ...confirmation, status: 'pending', error: resolveError.message }
            : confirmation
        )),
      })))
    } finally {
      confirmationRequestsRef.current.delete(confirmationId)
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
              onResolveConfirmation={resolveEventConfirmation}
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

      <Composer
        onSubmit={submitMessage}
        disabled={isStreaming}
        voiceOutputNotice={speechOutputSupported
          ? speechError
          : 'Speech output is not supported in this browser. Ruben’s replies will remain available as text.'}
      />
    </section>
  )
}
