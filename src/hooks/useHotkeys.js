import { useEffect } from 'react'
import { useUIStore } from '@/store/uiStore'

const navigationKeys = {
  h: '/',
  c: '/chat',
  p: '/planner',
  f: '/feed',
  l: '/learn',
}

function isEditableTarget(target) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.matches('input, textarea, select, [role="textbox"]'))
  )
}

export function useHotkeys({ onNavigate }) {
  useEffect(() => {
    let goSequenceStartedAt = 0

    function handleKeyDown(event) {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.shiftKey &&
        event.code === 'Space' &&
        !isEditableTarget(event.target) &&
        !useUIStore.getState().commandOpen
      ) {
        event.preventDefault()
        onNavigate('/ruben-mode')
        return
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        useUIStore.getState().setCommandOpen(true)
        return
      }

      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        isEditableTarget(event.target) ||
        useUIStore.getState().commandOpen
      ) {
        return
      }

      const key = event.key.toLowerCase()
      const now = Date.now()

      if (goSequenceStartedAt && now - goSequenceStartedAt <= 1000) {
        goSequenceStartedAt = 0
        const path = navigationKeys[key]
        if (path) {
          event.preventDefault()
          onNavigate(path)
        }
        return
      }

      goSequenceStartedAt = key === 'g' ? now : 0
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onNavigate])
}
