import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { getCalendarEvents } from '@/services/calendar'
import { deleteEvent as removeEvent, saveEvent, subscribeToEvents } from '@/services/events'

function messageOf(error) {
  return error instanceof Error ? error.message : 'An unexpected calendar event error occurred.'
}

function createInitialState(userId) {
  return {
    userId,
    events: [],
    googleEvents: [],
    googleConnected: false,
    loading: Boolean(userId),
    googleLoading: Boolean(userId),
    error: '',
    googleError: '',
  }
}

export function useEvents() {
  const { user } = useAuth()
  const userId = user?.uid
  const [state, setState] = useState(() => createInitialState(userId))
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    if (!userId) return undefined

    setState(createInitialState(userId))
    let active = true
    const unsubscribe = subscribeToEvents(
      userId,
      (nextEvents) => {
        if (!active) return
        setState((current) => current.userId === userId
          ? { ...current, events: nextEvents, loading: false, error: '' }
          : current)
      },
      (nextError) => {
        if (!active) return
        setState((current) => current.userId === userId
          ? { ...current, loading: false, error: messageOf(nextError) }
          : current)
      },
    )
    getCalendarEvents()
      .then(({ events: googleEvents, connected }) => {
        if (!active) return
        setState((current) => current.userId === userId
          ? {
              ...current,
              googleEvents,
              googleConnected: connected,
              googleLoading: false,
              googleError: '',
            }
          : current)
      })
      .catch((calendarError) => {
        if (!active) return
        setState((current) => current.userId === userId
          ? { ...current, googleLoading: false, googleError: messageOf(calendarError) }
          : current)
      })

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
      ? { ...current, loading: true, googleLoading: true, error: '', googleError: '' }
      : current)
    setRefreshKey((current) => current + 1)
  }, [userId])

  const isCurrentUser = state.userId === userId
  const mergedEvents = new Map(
    (isCurrentUser ? state.googleEvents : []).map((event) => [event.sourceId, event]),
  )
  if (isCurrentUser) {
    state.events.forEach((event) => mergedEvents.set(event.sourceId, event))
  }
  return {
    events: [...mergedEvents.values()],
    googleConnected: isCurrentUser && state.googleConnected,
    loading: isCurrentUser ? state.loading || state.googleLoading : Boolean(userId),
    error: isCurrentUser ? state.error || state.googleError : '',
    saveEvent: save,
    deleteEvent: remove,
    retry,
  }
}
