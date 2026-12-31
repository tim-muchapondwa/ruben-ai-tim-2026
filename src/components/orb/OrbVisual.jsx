import { motion, useReducedMotion } from 'framer-motion'
import { MicOff } from 'lucide-react'

const stateMotion = {
  idle: {
    core: { scale: [1, 1.035, 1], opacity: [0.82, 1, 0.82] },
    layer: { rotate: [0, 10, 0], scale: [1, 1.025, 1] },
    transition: { duration: 5, repeat: Infinity, ease: 'easeInOut' },
  },
  listening: {
    core: { scale: [1, 1.08, 1], opacity: [0.8, 1, 0.8] },
    layer: { rotate: [0, -18, 0], scale: [1, 1.06, 1] },
    transition: { duration: 1.6, repeat: Infinity, ease: 'easeInOut' },
  },
  thinking: {
    core: { scale: [0.96, 1.03, 0.96], opacity: [0.72, 1, 0.72] },
    layer: { rotate: [0, 360], scale: [1, 0.96, 1] },
    transition: { duration: 4, repeat: Infinity, ease: 'linear' },
  },
  speaking: {
    core: { scale: [0.96, 1.08, 0.96], opacity: [0.8, 1, 0.8] },
    layer: { rotate: [0, 12, 0], scale: [1, 1.08, 1] },
    transition: { duration: 0.9, repeat: Infinity, ease: 'easeInOut' },
  },
  muted: {
    core: { scale: 1, opacity: 0.68 },
    layer: { rotate: 0, scale: 0.94 },
    transition: { duration: 0.2 },
  },
  error: {
    core: { scale: [1, 1.035, 1], opacity: [0.8, 1, 0.8] },
    layer: { rotate: [0, -4, 4, 0], scale: [1, 1.02, 1] },
    transition: { duration: 0.7, repeat: Infinity, ease: 'easeInOut' },
  },
}

export default function OrbVisual({ state, size, audioLevel = 0 }) {
  const reduceMotion = useReducedMotion()
  const animation = stateMotion[state] ?? stateMotion.idle
  const audioResponsive = state === 'listening' && audioLevel > 0.01 && !reduceMotion
  const transition = reduceMotion
    ? { duration: 0 }
    : animation.transition
  const coreAnimation = audioResponsive
    ? { scale: 1 + audioLevel * 0.16, opacity: 0.8 + audioLevel * 0.2 }
    : animation.core
  const coreTransition = audioResponsive ? { duration: 0.08, ease: 'linear' } : transition

  return (
    <span
      className={`orb-visual orb-visual--${state}`}
      style={{ '--orb-size': `${size}px` }}
      aria-hidden="true"
    >
      <motion.span
        className="orb-visual__halo"
        animate={reduceMotion ? { opacity: state === 'idle' ? 0.35 : 0.55 } : {
          opacity: state === 'muted' ? 0 : [0.25, 0.55, 0.25],
          scale: state === 'listening' ? [1, 1.14, 1] : [1, 1.04, 1],
        }}
        transition={reduceMotion ? { duration: 0 } : transition}
      />
      {state === 'listening' && !reduceMotion && (
        <>
          <motion.span className="orb-visual__ripple orb-visual__ripple--one" />
          <motion.span className="orb-visual__ripple orb-visual__ripple--two" />
        </>
      )}
      <motion.span
        className="orb-visual__body"
        animate={reduceMotion ? { scale: 1 } : coreAnimation}
        transition={coreTransition}
      >
        <motion.span
          className="orb-visual__layer orb-visual__layer--one"
          animate={reduceMotion ? { rotate: 0 } : animation.layer}
          transition={transition}
        />
        <motion.span
          className="orb-visual__layer orb-visual__layer--two"
          animate={
            reduceMotion
              ? { rotate: 0 }
              : { rotate: typeof animation.layer.rotate === 'number' ? 0 : [0, -20, 0] }
          }
          transition={
            reduceMotion
              ? { duration: 0 }
              : { ...transition, delay: state === 'speaking' ? 0.12 : 0.35 }
          }
        />
        <span className="orb-visual__glint" />
        {state === 'muted' && <MicOff className="orb-visual__mute" />}
      </motion.span>
    </span>
  )
}
