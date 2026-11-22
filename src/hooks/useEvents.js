import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { deleteEvent as removeEvent, saveEvent, subscribeToEvents } from '@/services/events'

function messageOf(error) {
  return error instanceof Error ? error.message : 'An unexpected calendar event error occurred.'
}

export function useEvents() {
  const { user } = useAuth()
  const userId = user?.uid
  const [state, setState] = useState(() => ({
    userId,
    events: [],
    loading: Boolean(userId),
    error: '',
  }))
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    if (!userId) return undefined

    let active = true
    const unsubscribe = subscribeToEvents(
      userId,
      (nextEvents) => {
        if (!active) return
        setState({ userId, events: nextEvents, loading: false, error: '' })
      },
      (nextError) => {
        if (!active) return
        setState((current) => current.userId === userId
          ? { ...current, loading: false, error: messageOf(nextError) }
          : current)
      },
    )

    return () => {
      active = false
      unsubscribe()
    }
  }, [userId, refreshKey])

  const save = useCallback(async (event) => {
    if (!userId) {
      setState((current) => ({ ...current, error: 'Sign in before saving a calendar event.' }))
      return false
    }
    try {
      await saveEvent(userId, event)
      setState((current) => current.userId === userId ? { ...current, error: '' } : current)
      return true
    } catch (saveError) {
      setState((current) => current.userId === userId
        ? { ...current, error: messageOf(saveError) }
        : current)
      return false
    }
  }, [userId])

  const remove = useCallback(async (event) => {
    if (!userId) {
      setState((current) => ({ ...current, error: 'Sign in before deleting a calendar event.' }))
      return false
    }
    try {
      await removeEvent(userId, event)
      setState((current) => current.userId === userId ? { ...current, error: '' } : current)
      return true
    } catch (deleteError) {
      setState((current) => current.userId === userId
        ? { ...current, error: messageOf(deleteError) }
        : current)
      return false
    }
  }, [userId])

  const retry = useCallback(() => {
    setState((current) => current.userId === userId
      ? { ...current, loading: true, error: '' }
      : current)
    setRefreshKey((current) => current + 1)
  }, [userId])

  const isCurrentUser = state.userId === userId
  return {
    events: isCurrentUser ? state.events : [],
    loading: isCurrentUser ? state.loading : Boolean(userId),
    error: isCurrentUser ? state.error : '',
    saveEvent: save,
    deleteEvent: remove,
    retry,
  }
}
