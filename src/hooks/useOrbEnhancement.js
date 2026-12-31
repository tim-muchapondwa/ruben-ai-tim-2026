import { useEffect, useState } from 'react'

function supportsWebGL() {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    powerPreference: 'low-power',
  })
  if (!context) return false
  context.getExtension('WEBGL_lose_context')?.loseContext()
  return true
}

function hasSaverSignal(battery, connection) {
  return connection?.saveData === true
    || battery?.saverMode === true
    || Boolean(battery && !battery.charging && battery.level <= 0.2)
}

export function useOrbEnhancement() {
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const connection = navigator.connection
      ?? navigator.mozConnection
      ?? navigator.webkitConnection
    let battery = null
    let active = true

    function updateAvailability() {
      setEnabled(!motionPreference.matches && !hasSaverSignal(battery, connection) && supportsWebGL())
    }

    function subscribe(target, event, listener) {
      if (!target) return () => {}
      if (typeof target.addEventListener === 'function') {
        target.addEventListener(event, listener)
        return () => target.removeEventListener(event, listener)
      }
      target.addListener?.(listener)
      return () => {
        target.removeEventListener?.(event, listener)
        target.removeListener?.(listener)
      }
    }

    updateAvailability()
    const removeMotionListener = subscribe(motionPreference, 'change', updateAvailability)
    const removeConnectionListener = subscribe(connection, 'change', updateAvailability)

    if (typeof navigator.getBattery === 'function') {
      navigator.getBattery().then((result) => {
        if (!active) return
        battery = result
        battery.addEventListener?.('levelchange', updateAvailability)
        battery.addEventListener?.('chargingchange', updateAvailability)
        battery.addEventListener?.('saverModechange', updateAvailability)
        updateAvailability()
      }).catch(() => {
        if (active) setEnabled(false)
      })
    }

    return () => {
      active = false
      removeMotionListener()
      removeConnectionListener()
      battery?.removeEventListener?.('levelchange', updateAvailability)
      battery?.removeEventListener?.('chargingchange', updateAvailability)
      battery?.removeEventListener?.('saverModechange', updateAvailability)
    }
  }, [])

  return enabled
}
