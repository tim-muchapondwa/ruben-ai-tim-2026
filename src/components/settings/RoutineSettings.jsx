import { useEffect, useRef, useState } from 'react'
import Toggle from '@/components/ui/Toggle'
import { useAuth } from '@/hooks/useAuth'
import { defaultRoutineSettings } from '@/lib/routineSettings'
import { disablePushNotifications, enablePushNotifications } from '@/services/notifications'
import { getRoutineSettings, saveRoutineSettings } from '@/services/settings'
import { useSettingsStore } from '@/store/settingsStore'

function SettingRow({ title, description, children }) {
  return (
    <div className="settings-row">
      <div><h3>{title}</h3><p>{description}</p></div>
      {children}
    </div>
  )
}

export default function RoutineSettings() {
  const [saved, setSaved] = useState(false)
  const [preferenceError, setPreferenceError] = useState('')
  const [notificationsBusy, setNotificationsBusy] = useState(false)
  const [timeZoneInput, setTimeZoneInput] = useState(defaultRoutineSettings.timeZone)
  const [timeDrafts, setTimeDrafts] = useState({
    morningTime: defaultRoutineSettings.morningTime,
    eveningTime: defaultRoutineSettings.eveningTime,
  })
  const [preferenceState, setPreferenceState] = useState({ userId: null, loading: false })
  const settings = useSettingsStore()
  const setSetting = useSettingsStore((state) => state.setSetting)
  const { user } = useAuth()
  const saveTimeoutRef = useRef(null)
  const preferencesLoading = Boolean(user?.uid) &&
    (preferenceState.userId !== user.uid || preferenceState.loading)

  useEffect(() => () => window.clearTimeout(saveTimeoutRef.current), [])

  useEffect(() => {
    if (!user?.uid) return undefined
    let active = true
    getRoutineSettings(user.uid)
      .then((routineSettings) => {
        if (!active) return
        Object.entries(routineSettings).forEach(([key, value]) => setSetting(key, value))
        setTimeZoneInput(routineSettings.timeZone)
        setTimeDrafts({
          morningTime: routineSettings.morningTime,
          eveningTime: routineSettings.eveningTime,
        })
        setPreferenceState({ userId: user.uid, loading: false })
      })
      .catch((error) => {
        if (!active) return
        setPreferenceError(error.message)
        setPreferenceState({ userId: user.uid, loading: false })
      })
    return () => {
      active = false
    }
  }, [user?.uid, setSetting])

  function routineSnapshot(overrides = {}) {
    const current = useSettingsStore.getState()
    return {
      morningBriefing: current.morningBriefing,
      eveningReview: current.eveningReview,
      notifications: current.notifications,
      morningTime: current.morningTime,
      eveningTime: current.eveningTime,
      timeZone: current.timeZone,
      ...overrides,
    }
  }

  function markSaved() {
    window.clearTimeout(saveTimeoutRef.current)
    setSaved(true)
    saveTimeoutRef.current = window.setTimeout(() => setSaved(false), 1800)
  }

  function saveRoutinePreference(key, value) {
    const previous = useSettingsStore.getState()[key]
    if (previous === value) return
    const next = routineSnapshot({ [key]: value })
    setSetting(key, value)
    setPreferenceError('')
    saveRoutineSettings(user.uid, next)
      .then(markSaved)
      .catch((error) => {
        setSetting(key, previous)
        if (key === 'morningTime' || key === 'eveningTime') {
          setTimeDrafts((current) => ({ ...current, [key]: previous }))
        }
        if (key === 'timeZone') setTimeZoneInput(previous)
        setPreferenceError(error.message)
      })
  }

  async function handleNotifications(enabled) {
    if (notificationsBusy || preferencesLoading) return
    setNotificationsBusy(true)
    setPreferenceError('')
    try {
      if (enabled) {
        await enablePushNotifications()
        await saveRoutineSettings(user.uid, routineSnapshot({ notifications: true }))
        setSetting('notifications', true)
      } else {
        await saveRoutineSettings(user.uid, routineSnapshot({ notifications: false }))
        setSetting('notifications', false)
        await disablePushNotifications()
      }
      markSaved()
    } catch (error) {
      setPreferenceError(error.message)
    } finally {
      setNotificationsBusy(false)
    }
  }

  function saveTimeZone() {
    const timeZone = timeZoneInput.trim()
    try {
      new Intl.DateTimeFormat('en-US', { timeZone }).format()
    } catch {
      setPreferenceError('Enter a valid IANA timezone, such as Africa/Johannesburg.')
      setTimeZoneInput(settings.timeZone)
      return
    }
    saveRoutinePreference('timeZone', timeZone)
  }

  return (
    <section className="settings-group" aria-labelledby="settings-routine">
      <h2 id="settings-routine">Daily rhythm</h2>
      {saved && <p className="settings-saved" role="status">Routine preferences saved.</p>}
      {preferenceError && <p className="settings-preference-error" role="alert">{preferenceError}</p>}
      <SettingRow title="Morning briefing" description="A gentle summary to start your day.">
        <Toggle checked={settings.morningBriefing} label="" aria-label="Morning briefing" disabled={preferencesLoading} onChange={(value) => saveRoutinePreference('morningBriefing', value)} />
      </SettingRow>
      <SettingRow title="Evening review" description="A short look back before you wind down.">
        <Toggle checked={settings.eveningReview} label="" aria-label="Evening review" disabled={preferencesLoading} onChange={(value) => saveRoutinePreference('eveningReview', value)} />
      </SettingRow>
      <SettingRow title="Morning briefing time" description={`Scheduled in ${settings.timeZone}.`}>
        <input
          type="time"
          value={timeDrafts.morningTime}
          aria-label="Morning briefing time"
          disabled={preferencesLoading}
          onChange={(event) => setTimeDrafts((current) => ({ ...current, morningTime: event.target.value }))}
          onBlur={() => saveRoutinePreference('morningTime', timeDrafts.morningTime)}
        />
      </SettingRow>
      <SettingRow title="Evening review time" description={`Scheduled in ${settings.timeZone}.`}>
        <input
          type="time"
          value={timeDrafts.eveningTime}
          aria-label="Evening review time"
          disabled={preferencesLoading}
          onChange={(event) => setTimeDrafts((current) => ({ ...current, eveningTime: event.target.value }))}
          onBlur={() => saveRoutinePreference('eveningTime', timeDrafts.eveningTime)}
        />
      </SettingRow>
      <SettingRow title="Routine timezone" description="Use an IANA timezone, for example Africa/Johannesburg.">
        <input
          type="text"
          value={timeZoneInput}
          aria-label="Routine timezone"
          disabled={preferencesLoading}
          onChange={(event) => setTimeZoneInput(event.target.value)}
          onBlur={saveTimeZone}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur()
          }}
        />
      </SettingRow>
      <SettingRow title="Browser notifications" description="Ask before sending reminders to this browser.">
        <Toggle
          checked={settings.notifications}
          label=""
          aria-label="Browser notifications"
          disabled={preferencesLoading || notificationsBusy}
          onChange={handleNotifications}
        />
      </SettingRow>
    </section>
  )
}
