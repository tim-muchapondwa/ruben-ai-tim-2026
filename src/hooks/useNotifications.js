import { useEffect, useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { subscribeToNotifications } from '@/services/notifications'

export function useNotifications() {
  const { user } = useAuth()
  const userId = user?.uid
  const [state, setState] = useState({
    userId: null,
    notifications: [],
    loading: true,
    error: '',
  })

  useEffect(() => {
    if (!userId) return undefined
    let active = true
    const unsubscribe = subscribeToNotifications(
      userId,
      (notifications) => {
        if (active) setState({ userId, notifications, loading: false, error: '' })
      },
      (error) => {
        if (active) setState({
          userId,
          notifications: [],
          loading: false,
          error: error.message || 'Notifications could not be loaded.',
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
    : { userId, notifications: [], loading: Boolean(userId), error: '' }
}
