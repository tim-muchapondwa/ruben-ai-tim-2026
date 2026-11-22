import { useCallback, useRef, useState } from 'react'
import { ArrowUp, Mic, MicOff } from 'lucide-react'
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition'

const suggestions = [
  'What’s next on my calendar?',
  'Help me plan a focus session',
  'Give me a quick check-in',
]

export default function Composer({ onSubmit, disabled = false }) {
  const [message, setMessage] = useState('')
  const [notice, setNotice] = useState('')
  const textareaRef = useRef(null)
  const appendTranscript = useCallback((spokenText) => {
    setMessage((current) => [current.trim(), spokenText.trim()].filter(Boolean).join(' '))
    textareaRef.current?.focus()
  }, [])
  const {
    supported: voiceSupported,
    listening,
    start,
    stop,
    error: voiceError,
  } = useSpeechRecognition(appendTranscript)

  function submit(event) {
    event.preventDefault()
    if (!message.trim() || disabled) return
    onSubmit(message.trim())
    setMessage('')
    setNotice('')
    textareaRef.current?.focus()
  }

  function chooseSuggestion(suggestion) {
    setMessage('')
    onSubmit(suggestion)
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      event.currentTarget.form.requestSubmit()
    }
  }

  function startVoiceInput() {
    if (!voiceSupported) {
      setNotice('Voice input is not supported in this browser.')
      return
    }
    setNotice('')
    start()
  }

  function handleMicDown(event) {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    startVoiceInput()
  }

  return (
    <div className="chat-composer-wrap">
      <form className="chat-composer" onSubmit={submit}>
        <label className="sr-only" htmlFor="chat-message">Message Ruben</label>
        <textarea
          ref={textareaRef}
          id="chat-message"
          rows={1}
          value={message}
          onChange={(event) => {
            setMessage(event.target.value)
            setNotice('')
          }}
          onKeyDown={handleKeyDown}
          placeholder="Message Ruben…"
          disabled={disabled}
          aria-describedby="chat-composer-hint"
        />
        <button
          className={`chat-composer__mic${listening ? ' is-listening' : ''}`}
          type="button"
          aria-label={listening ? 'Stop voice input' : 'Hold to talk'}
          aria-pressed={listening}
          title={voiceSupported ? 'Hold to talk' : 'Voice input unavailable'}
          disabled={disabled}
          onPointerDown={handleMicDown}
          onPointerUp={stop}
          onPointerCancel={stop}
          onLostPointerCapture={stop}
          onKeyDown={(event) => {
            if ([' ', 'Enter'].includes(event.key) && !event.repeat) {
              event.preventDefault()
              startVoiceInput()
            }
          }}
          onKeyUp={(event) => {
            if ([' ', 'Enter'].includes(event.key)) stop()
          }}
        >
          {listening ? <MicOff size={17} aria-hidden="true" /> : <Mic size={17} aria-hidden="true" />}
        </button>
        <button
          className="chat-composer__send"
          type="submit"
          aria-label="Send message"
          disabled={!message.trim() || disabled}
        >
          <ArrowUp size={18} aria-hidden="true" />
        </button>
      </form>
      <div className="chat-composer__footer">
        <p id="chat-composer-hint">Enter to send · Shift + Enter for a new line</p>
        <span role="status" aria-live="polite">{voiceError || notice}</span>
      </div>
      <div className="chat-suggestions" aria-label="Suggested messages">
        {suggestions.map((suggestion) => (
          <button
            className="chat-suggestion"
            key={suggestion}
            type="button"
            disabled={disabled}
            onClick={() => chooseSuggestion(suggestion)}
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  )
}
