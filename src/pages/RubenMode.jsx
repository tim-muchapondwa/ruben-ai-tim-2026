import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Mic, MicOff } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Button from '@/components/ui/Button'
import Orb from '@/components/orb/Orb'
import { useOrbStore } from '@/store/orbStore'

const transcriptLines = [
  'I’m here. Take your time.',
  'What would feel useful right now?',
  'We can start with one small thing.',
]

export default function RubenMode() {
  const [lineIndex, setLineIndex] = useState(0)
  const navigate = useNavigate()
  const state = useOrbStore((store) => store.state)
  const toggleMuted = useOrbStore((store) => store.toggleMuted)
  const isMuted = state === 'muted'

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLineIndex((current) => (current + 1) % transcriptLines.length)
    }, 5200)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        navigate('/', { replace: true })
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [navigate])

  function exitMode() {
    navigate('/', { replace: true })
  }

  return (
    <section className="ruben-mode" aria-label="Ruben Mode">
      <div className="ruben-mode__center">
        <Orb size={240} showDevControls={false} statusVisuallyHidden interactive={false} />
        <div className="ruben-mode__transcript" aria-live="polite" aria-atomic="true">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={lineIndex}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 0.78, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.45, ease: [0.2, 0, 0, 1] }}
            >
              {transcriptLines[lineIndex]}
            </motion.p>
          </AnimatePresence>
        </div>
        <span className="ruben-mode__status" role="status">
          {isMuted ? 'Ruben muted' : 'Ruben is here'}
        </span>
      </div>
      <div className="ruben-mode__controls" aria-label="Ruben Mode controls">
        <Button
          variant="ghost"
          className="ruben-mode__control"
          aria-label={isMuted ? 'Unmute Ruben' : 'Mute Ruben'}
          aria-pressed={isMuted}
          onClick={toggleMuted}
        >
          {isMuted ? <MicOff size={17} aria-hidden="true" /> : <Mic size={17} aria-hidden="true" />}
          {isMuted ? 'Unmute' : 'Mute'}
        </Button>
        <Button
          variant="ghost"
          className="ruben-mode__control"
          aria-label="Exit Ruben Mode"
          onClick={exitMode}
        >
          <ArrowLeft size={17} aria-hidden="true" />
          Exit
        </Button>
      </div>
    </section>
  )
}
