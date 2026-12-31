import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useOrbStore } from '@/store/orbStore'
import StatusPill from './StatusPill'
import { orbStates } from './orbStates'
import { useOrbEnhancement } from '@/hooks/useOrbEnhancement'

const OrbRibbon = lazy(() => import('./OrbRibbon'))
const OrbVisual = lazy(() => import('./OrbVisual'))

export default function Orb({
  size = 160,
  showDevControls = import.meta.env.DEV,
  statusVisuallyHidden = false,
  interactive = true,
  doubleTapToMode = true,
}) {
  const [orbSize, setOrbSize] = useState(size)
  const [ribbonUnavailable, setRibbonUnavailable] = useState(false)
  const tapTimerRef = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()
  const state = useOrbStore((store) => store.state)
  const audioLevel = useOrbStore((store) => store.audioLevel)
  const toolName = useOrbStore((store) => store.toolName)
  const toggleMuted = useOrbStore((store) => store.toggleMuted)
  const setState = useOrbStore((store) => store.setState)
  const setToolName = useOrbStore((store) => store.setToolName)
  const canUseRibbon = useOrbEnhancement()
  const isMuted = state === 'muted'
  const stateDescription = orbStates[state]?.description ?? orbStates.idle.description
  const useRibbon = canUseRibbon && !ribbonUnavailable
  const markRibbonUnavailable = useCallback(() => setRibbonUnavailable(true), [])

  if (![56, 160, 240].includes(orbSize)) {
    throw new RangeError(`Orb size must be 56, 160, or 240; received ${orbSize}.`)
  }

  useEffect(() => () => window.clearTimeout(tapTimerRef.current), [])

  function handleOrbClick(event) {
    if (!doubleTapToMode) {
      toggleMuted()
      return
    }

    if (event.detail === 0) {
      window.clearTimeout(tapTimerRef.current)
      tapTimerRef.current = null
      navigate('/ruben-mode')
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
          aria-label={`${isMuted ? 'Unmute' : 'Mute'} Ruben. ${stateDescription}. Double-click or activate by keyboard to open Ruben Mode.`}
          aria-pressed={isMuted}
          onClick={handleOrbClick}
          style={{ '--orb-size': `${orbSize}px` }}
        >
          <Suspense fallback={<span className={`orb-loading orb-loading--${state}`} aria-hidden="true" />}>
            {useRibbon ? (
              <OrbRibbon
                size={orbSize}
                state={state}
                audioLevel={audioLevel}
                onUnavailable={markRibbonUnavailable}
              />
            ) : (
              <OrbVisual size={orbSize} state={state} audioLevel={audioLevel} />
            )}
          </Suspense>
        </button>
      ) : (
        <div className={`orb-button orb-button--${state}`} aria-hidden="true" style={{ '--orb-size': `${orbSize}px` }}>
          <Suspense fallback={<span className={`orb-loading orb-loading--${state}`} aria-hidden="true" />}>
            {useRibbon ? (
              <OrbRibbon
                size={orbSize}
                state={state}
                audioLevel={audioLevel}
                onUnavailable={markRibbonUnavailable}
              />
            ) : (
              <OrbVisual size={orbSize} state={state} audioLevel={audioLevel} />
            )}
          </Suspense>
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
