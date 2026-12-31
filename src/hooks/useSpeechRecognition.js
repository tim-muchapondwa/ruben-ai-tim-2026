import { useCallback, useEffect, useRef, useState } from 'react'
import { useOrbStore } from '@/store/orbStore'

function getRecognitionConstructor() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null
}

function getAudioContextConstructor() {
  if (typeof window === 'undefined') return null
  return window.AudioContext ?? window.webkitAudioContext ?? null
}

export function useSpeechRecognition(onTranscript) {
  const recognitionRef = useRef(null)
  const onTranscriptRef = useRef(onTranscript)
  const meterRef = useRef(null)
  const [supported] = useState(() => Boolean(getRecognitionConstructor()))
  const [listening, setListening] = useState(false)
  const [error, setError] = useState('')
  const state = useOrbStore((store) => store.state)
  const setOrbState = useOrbStore((store) => store.setState)
  const setAudioLevel = useOrbStore((store) => store.setAudioLevel)

  useEffect(() => {
    onTranscriptRef.current = onTranscript
  }, [onTranscript])

  const stopMeter = useCallback(() => {
    const meter = meterRef.current
    meterRef.current = null
    if (!meter) return

    window.cancelAnimationFrame(meter.frameId)
    meter.stream.getTracks().forEach((track) => track.stop())
    meter.source.disconnect()
    meter.context.close().catch((meterError) => {
      console.warn('Could not close the microphone audio context.', meterError)
    })
    setAudioLevel(0)
  }, [setAudioLevel])

  const startMeter = useCallback(async (recognition) => {
    const AudioContextConstructor = getAudioContextConstructor()
    if (!AudioContextConstructor || !navigator.mediaDevices?.getUserMedia) return

    let stream
    let context
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (recognitionRef.current !== recognition) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }

      context = new AudioContextConstructor()
      await context.resume()
      if (recognitionRef.current !== recognition) {
        stream.getTracks().forEach((track) => track.stop())
        await context.close()
        return
      }
      const analyser = context.createAnalyser()
      analyser.fftSize = 256
      const source = context.createMediaStreamSource(stream)
      source.connect(analyser)
      const samples = new Uint8Array(analyser.fftSize)
      const meter = { stream, context, source, analyser, frameId: 0 }
      meterRef.current = meter

      let lastUpdate = 0
      let smoothedLevel = 0
      const updateLevel = (time) => {
        if (meterRef.current !== meter) return
        analyser.getByteTimeDomainData(samples)
        const sum = samples.reduce((total, sample) => {
          const amplitude = sample / 128 - 1
          return total + amplitude * amplitude
        }, 0)
        smoothedLevel = smoothedLevel * 0.7 + Math.min(1, Math.sqrt(sum / samples.length) * 3) * 0.3
        if (time - lastUpdate > 50) {
          setAudioLevel(smoothedLevel)
          lastUpdate = time
        }
        meter.frameId = window.requestAnimationFrame(updateLevel)
      }
      meter.frameId = window.requestAnimationFrame(updateLevel)
    } catch (meterError) {
      stream?.getTracks().forEach((track) => track.stop())
      if (context && context.state !== 'closed') {
        context.close().catch((closeError) => {
          console.warn('Could not close the microphone audio context.', closeError)
        })
      }
      console.info('Audio-reactive orb animation is unavailable.', meterError)
    }
  }, [setAudioLevel])

  const stop = useCallback(() => {
    const recognition = recognitionRef.current
    recognitionRef.current = null
    if (recognition) {
      try {
        recognition.stop()
      } catch (stopError) {
        if (stopError.name !== 'InvalidStateError') {
          setError('Voice input could not stop cleanly. You can continue by typing.')
          console.warn('Could not stop speech recognition.', stopError)
        }
      }
    }
    setListening(false)
    stopMeter()
    if (useOrbStore.getState().state === 'listening') setOrbState('idle')
  }, [setError, setOrbState, stopMeter])

  const abort = useCallback(() => {
    const recognition = recognitionRef.current
    recognitionRef.current = null
    try {
      recognition?.abort()
    } catch (abortError) {
      if (abortError.name !== 'InvalidStateError') {
        console.warn('Could not abort speech recognition.', abortError)
      }
    }
    setListening(false)
    stopMeter()
    if (useOrbStore.getState().state === 'listening') setOrbState('idle')
  }, [setOrbState, stopMeter])

  const start = useCallback(() => {
    if (useOrbStore.getState().state === 'muted') {
      setError('Ruben is muted. Unmute him to use voice input, or type your message.')
      return
    }
    const Recognition = getRecognitionConstructor()
    if (!Recognition) {
      setError('Voice input is not supported in this browser. Type your message instead.')
      return
    }
    if (recognitionRef.current) return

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
      const messages = {
        'not-allowed': 'Microphone access was denied. Allow it in your browser, or type your message.',
        'service-not-allowed': 'Voice input is unavailable. Type your message instead.',
        'audio-capture': 'No microphone was found. Connect one or type your message.',
        'no-speech': 'No speech was detected. Try again or type your message.',
        network: 'Voice input needs a network connection. Type your message instead.',
      }
      setError(messages[event.error] || 'Voice input failed. Type your message instead.')
      setListening(false)
      stopMeter()
      if (useOrbStore.getState().state === 'listening') setOrbState('error')
    }
    recognition.onend = () => {
      setListening(false)
      stopMeter()
      if (recognitionRef.current === recognition) recognitionRef.current = null
      if (useOrbStore.getState().state === 'listening') setOrbState('idle')
    }
    recognitionRef.current = recognition

    try {
      recognition.start()
      setError('')
      setListening(true)
      setOrbState('listening')
      void startMeter(recognition)
    } catch (startError) {
      recognitionRef.current = null
      if (startError.name !== 'InvalidStateError') {
        setError('Voice input could not start. Check microphone access or type your message.')
      }
      setListening(false)
    }
  }, [setOrbState, startMeter, stopMeter])

  useEffect(() => {
    if (state === 'muted' && recognitionRef.current) abort()
  }, [abort, state])

  useEffect(() => () => abort(), [abort])

  return { supported, listening, start, stop, error }
}
