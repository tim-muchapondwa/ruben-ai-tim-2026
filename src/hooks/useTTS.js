import { useCallback, useEffect, useRef, useState } from 'react'
import { useOrbStore } from '@/store/orbStore'

function supportsSpeechSynthesis() {
  return typeof window !== 'undefined' &&
    typeof window.speechSynthesis?.speak === 'function' &&
    typeof window.SpeechSynthesisUtterance === 'function'
}

export function useTTS() {
  const utteranceRef = useRef(null)
  const [supported] = useState(supportsSpeechSynthesis)
  const [speaking, setSpeaking] = useState(false)
  const [error, setError] = useState('')
  const state = useOrbStore((store) => store.state)
  const setOrbState = useOrbStore((store) => store.setState)

  const stop = useCallback(() => {
    utteranceRef.current = null
    if (supported) window.speechSynthesis.cancel()
    setSpeaking(false)
    if (useOrbStore.getState().state === 'speaking') setOrbState('idle')
  }, [setOrbState, supported])

  const speak = useCallback((text) => {
    const cleanText = typeof text === 'string' ? text.trim() : ''
    if (!cleanText) return false
    if (!supported) {
      setError('Speech output is not supported in this browser. Ruben’s replies will remain available as text.')
      return false
    }
    if (useOrbStore.getState().state === 'muted') return false

    stop()
    setError('')
    const utterance = new window.SpeechSynthesisUtterance(cleanText)
    utteranceRef.current = utterance
    utterance.onstart = () => {
      if (utteranceRef.current !== utterance) return
      if (useOrbStore.getState().state === 'muted') {
        stop()
        return
      }
      setSpeaking(true)
      setOrbState('speaking')
    }
    utterance.onend = () => {
      if (utteranceRef.current !== utterance) return
      utteranceRef.current = null
      setSpeaking(false)
      if (useOrbStore.getState().state === 'speaking') setOrbState('idle')
    }
    utterance.onerror = (event) => {
      if (utteranceRef.current !== utterance) return
      utteranceRef.current = null
      setSpeaking(false)
      if (event.error === 'canceled' || event.error === 'interrupted') {
        if (useOrbStore.getState().state === 'speaking') setOrbState('idle')
        return
      }
      setError('Speech playback failed. Ruben’s reply is still available as text.')
      if (useOrbStore.getState().state === 'speaking') setOrbState('error')
    }

    setSpeaking(true)
    setOrbState('speaking')
    try {
      window.speechSynthesis.speak(utterance)
    } catch {
      utteranceRef.current = null
      setSpeaking(false)
      setError('Speech playback failed. Ruben’s reply is still available as text.')
      if (useOrbStore.getState().state === 'speaking') setOrbState('error')
      return false
    }
    return true
  }, [setOrbState, stop, supported])

  useEffect(() => {
    if (state === 'muted' && utteranceRef.current) stop()
  }, [state, stop])

  useEffect(() => {
    function interruptOnEscape(event) {
      if (event.key === 'Escape' && utteranceRef.current) {
        event.preventDefault()
        stop()
      }
    }
    window.addEventListener('keydown', interruptOnEscape)
    return () => window.removeEventListener('keydown', interruptOnEscape)
  }, [stop])

  useEffect(() => () => {
    utteranceRef.current = null
    if (supported) window.speechSynthesis.cancel()
    if (useOrbStore.getState().state === 'speaking') setOrbState('idle')
  }, [setOrbState, supported])

  return { supported, speaking, error, speak, stop }
}
