import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useOrbStore } from '@/store/orbStore'
import OrbVisual from './OrbVisual'
import StatusPill from './StatusPill'
import { orbStates } from './orbStates'

export default function Orb({
  size = 160,
  showDevControls = import.meta.env.DEV,
  statusVisuallyHidden = false,
  interactive = true,
  doubleTapToMode = true,
}) {
  const [orbSize, setOrbSize] = useState(size)
  const tapTimerRef = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()
  const state = useOrbStore((store) => store.state)
  const toolName = useOrbStore((store) => store.toolName)
  const toggleMuted = useOrbStore((store) => store.toggleMuted)
  const setState = useOrbStore((store) => store.setState)
  const setToolName = useOrbStore((store) => store.setToolName)
  const isMuted = state === 'muted'
  const stateDescription = orbStates[state]?.description ?? orbStates.idle.description

  if (![56, 160, 240].includes(orbSize)) {
    throw new RangeError(`Orb size must be 56, 160, or 240; received ${orbSize}.`)
  }

  useEffect(() => () => window.clearTimeout(tapTimerRef.current), [])

  function handleOrbClick() {
    if (!doubleTapToMode) {
      toggleMuted()
      return
    }

    if (tapTimerRef.current) {
      window.clearTimeout(tapTimerRef.current)
      tapTimerRef.current = null
      if (location.pathname !== '/ruben-mode') navigate('/ruben-mode')
      return
    }

    tapTimerRef.current = window.setTimeout(() => {
      tapTimerRef.current = null
      toggleMuted()
    }, 350)
  }

  return (
    <div className="orb-wrap">
      {interactive ? (
        <button
          className={`orb-button orb-button--${state}`}
          type="button"
          aria-label={`${isMuted ? 'Unmute' : 'Mute'} Ruben. ${stateDescription}. Double-tap to open Ruben Mode.`}
          aria-pressed={isMuted}
          onClick={handleOrbClick}
          style={{ '--orb-size': `${orbSize}px` }}
        >
          <OrbVisual size={orbSize} state={state} />
        </button>
      ) : (
        <div className={`orb-button orb-button--${state}`} aria-hidden="true" style={{ '--orb-size': `${orbSize}px` }}>
          <OrbVisual size={orbSize} state={state} />
        </div>
      )}
      <StatusPill
        state={state}
        toolName={toolName}
        visuallyHidden={statusVisuallyHidden}
      />
      {showDevControls && (
        <div className="orb-dev" aria-label="Orb development controls">
          <div className="orb-dev__states" role="group" aria-label="Orb state">
            {Object.entries(orbStates).map(([name, details]) => (
              <button
                key={name}
                className="orb-dev__state"
                type="button"
                aria-pressed={state === name}
                onClick={() => setState(name)}
              >
                {details.label}
              </button>
            ))}
          </div>
          <div className="orb-dev__sizes" role="group" aria-label="Orb size">
            {[56, 160, 240].map((option) => (
              <button
                key={option}
                className="orb-dev__size"
                type="button"
                aria-pressed={orbSize === option}
                onClick={() => setOrbSize(option)}
              >
                {option}
              </button>
            ))}
          </div>
          <label className="orb-dev__tool">
            Status or tool name
            <input
              value={toolName}
              onChange={(event) => setToolName(event.target.value)}
              placeholder="Optional"
            />
          </label>
        </div>
      )}
    </div>
  )
}
