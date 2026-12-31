import { useEffect, useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { subscribeToBriefing } from '@/services/briefings'

export function useBriefing() {
  const { user } = useAuth()
  const userId = user?.uid
  const [state, setState] = useState({ userId: null, briefing: null, error: '' })

  useEffect(() => {
    if (!userId) return undefined
    let active = true
    const unsubscribe = subscribeToBriefing(
      userId,
      (briefing) => {
        if (active) setState({ userId, briefing, error: '' })
      },
      (error) => {
        if (active) setState({
          userId,
          briefing: null,
          error: error.message || 'Your briefing could not be loaded.',
        })
      },
    )
    return () => {
      active = false
      unsubscribe()
    }
  }, [userId])

  return state.userId === userId
    ? state
    : { userId, briefing: null, error: '' }
}
