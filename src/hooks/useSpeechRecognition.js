import { useCallback, useEffect, useRef, useState } from 'react'

function getRecognitionConstructor() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null
}

export function useSpeechRecognition(onTranscript) {
  const recognitionRef = useRef(null)
  const onTranscriptRef = useRef(onTranscript)
  const [supported] = useState(() => Boolean(getRecognitionConstructor()))
  const [listening, setListening] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    onTranscriptRef.current = onTranscript
  }, [onTranscript])

  const start = useCallback(() => {
    const Recognition = getRecognitionConstructor()
    if (!Recognition) {
      setError('Voice input is not supported in this browser.')
      return
    }

    recognitionRef.current?.abort()
    const recognition = new Recognition()
    recognition.continuous = false
    recognition.interimResults = false
    recognition.lang = navigator.language || 'en-US'
    recognition.onresult = (event) => {
      const spokenText = Array.from(event.results)
        .slice(event.resultIndex)
        .filter((result) => result.isFinal)
        .map((result) => result[0].transcript)
        .join(' ')
        .trim()
      if (spokenText) onTranscriptRef.current?.(spokenText)
    }
    recognition.onerror = (event) => {
      setError(event.error === 'not-allowed'
        ? 'Microphone access was denied.'
        : `Voice input failed: ${event.error}.`)
      setListening(false)
    }
    recognition.onend = () => {
      setListening(false)
      if (recognitionRef.current === recognition) recognitionRef.current = null
    }
    recognitionRef.current = recognition

    try {
      recognition.start()
      setError('')
      setListening(true)
    } catch (startError) {
      if (startError.name !== 'InvalidStateError') throw startError
    }
  }, [])

  const stop = useCallback(() => {
    recognitionRef.current?.stop()
    setListening(false)
  }, [])

  useEffect(() => () => {
    recognitionRef.current?.abort()
  }, [])

  return { supported, listening, start, stop, error }
}
