import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowUp, Mic, MicOff } from 'lucide-react'
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition'
import { useOrbStore } from '@/store/orbStore'

const suggestions = [
  'What’s next on my calendar?',
  'Help me plan a focus session',
  'Give me a quick check-in',
]

export default function Composer({ onSubmit, disabled = false, voiceOutputNotice = '' }) {
  const [message, setMessage] = useState('')
  const [notice, setNotice] = useState('')
  const textareaRef = useRef(null)
  const spaceHeldRef = useRef(false)
  const isMuted = useOrbStore((store) => store.state === 'muted')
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

  const startVoiceInput = useCallback(() => {
    if (!voiceSupported) {
      setNotice('Voice input is not supported in this browser. Type your message instead.')
      return
    }
    if (isMuted) {
      setNotice('Ruben is muted. Unmute him to use voice input, or type your message.')
      return
    }
    setNotice('')
    start()
  }, [isMuted, start, voiceSupported])

  useEffect(() => {
    function isEditableTarget(target) {
      return target instanceof Element && Boolean(
        (target instanceof HTMLElement && target.isContentEditable) ||
        target.closest('a, button, input, textarea, select, [role="button"]'),
      )
    }

    function handleGlobalKeyDown(event) {
      if (
        event.code !== 'Space' ||
        event.repeat ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        disabled ||
        isMuted ||
        isEditableTarget(event.target)
      ) return

      event.preventDefault()
      spaceHeldRef.current = true
      startVoiceInput()
    }

    function handleGlobalKeyUp(event) {
      if (event.code !== 'Space' || !spaceHeldRef.current) return
      spaceHeldRef.current = false
      stop()
    }

    window.addEventListener('keydown', handleGlobalKeyDown)
    window.addEventListener('keyup', handleGlobalKeyUp)
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown)
      window.removeEventListener('keyup', handleGlobalKeyUp)
    }
  }, [disabled, isMuted, startVoiceInput, stop])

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

  function handleMicDown(event) {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    startVoiceInput()
  }

  const statusMessage = [
    voiceError,
    notice,
    isMuted && 'Ruben is muted. Unmute him to use voice input.',
    voiceOutputNotice,
    !voiceSupported && 'Voice input is not supported in this browser. Type your message instead.',
  ].filter(Boolean).join(' ')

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
          aria-label={isMuted
            ? 'Voice input is unavailable while Ruben is muted'
            : listening ? 'Stop voice input' : voiceSupported ? 'Hold to talk' : 'Voice input unavailable'}
          aria-pressed={listening}
          title={voiceSupported ? 'Hold to talk' : 'Voice input unavailable; type your message'}
          disabled={disabled || isMuted}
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
          {listening || isMuted
            ? <MicOff size={17} aria-hidden="true" />
            : <Mic size={17} aria-hidden="true" />}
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
        <p id="chat-composer-hint">Hold Space outside the message field or hold the mic to talk · Enter to send · Esc stops speech</p>
        <span role="status" aria-live="polite">{statusMessage}</span>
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
