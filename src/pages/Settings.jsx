import { useEffect, useRef, useState } from 'react'
import { Check, LogOut, SlidersHorizontal, UserRound } from 'lucide-react'
import SectionPage from '@/components/shell/SectionPage'
import Toggle from '@/components/ui/Toggle'
import { useSettingsStore } from '@/store/settingsStore'
import { useAuth } from '@/hooks/useAuth'

function SettingRow({ title, description, children }) {
  return (
    <div className="settings-row">
      <div><h3>{title}</h3><p>{description}</p></div>
      {children}
    </div>
  )
}

export default function Settings() {
  const [saved, setSaved] = useState(false)
  const [accountError, setAccountError] = useState('')
  const settings = useSettingsStore()
  const { user, signOutUser } = useAuth()
  const saveTimeoutRef = useRef(null)

  useEffect(() => () => window.clearTimeout(saveTimeoutRef.current), [])

  function save(key, value) {
    settings.setSetting(key, value)
    setSaved(true)
    window.clearTimeout(saveTimeoutRef.current)
    saveTimeoutRef.current = window.setTimeout(() => setSaved(false), 1800)
  }

  function toggleTheme() {
    settings.toggleTheme()
    setSaved(true)
    window.clearTimeout(saveTimeoutRef.current)
    saveTimeoutRef.current = window.setTimeout(() => setSaved(false), 1800)
  }

  async function handleSignOut() {
    setAccountError('')
    try {
      await signOutUser()
    } catch (error) {
      setAccountError(error.message)
    }
  }

  return (
    <SectionPage title="Settings" description="Make Ruben feel right for you.">
      <div className="settings-page">
        <p className="settings-saved" role="status" aria-live="polite">
          <Check size={14} aria-hidden="true" /> {saved ? 'Changes saved' : 'Changes save automatically'}
        </p>
        <section className="settings-group" aria-labelledby="settings-appearance">
          <h2 id="settings-appearance"><SlidersHorizontal size={16} aria-hidden="true" /> Appearance</h2>
          <SettingRow title="Light theme" description="Use a brighter canvas and darker text.">
            <Toggle checked={settings.theme === 'light'} label="" aria-label="Light theme" onChange={toggleTheme} />
          </SettingRow>
          <SettingRow title="Start page" description="Choose where Ruben opens first.">
            <select aria-label="Start page" value={settings.startPage} onChange={(event) => save('startPage', event.target.value)}>
              <option value="home">Home</option><option value="chat">Chat</option><option value="planner">Planner</option>
            </select>
          </SettingRow>
        </section>
        <section className="settings-group" aria-labelledby="settings-routine">
          <h2 id="settings-routine">Daily rhythm</h2>
          <SettingRow title="Morning briefing" description="A gentle summary to start your day.">
            <Toggle checked={settings.morningBriefing} label="" aria-label="Morning briefing" onChange={(value) => save('morningBriefing', value)} />
          </SettingRow>
          <SettingRow title="Evening review" description="A short look back before you wind down.">
            <Toggle checked={settings.eveningReview} label="" aria-label="Evening review" onChange={(value) => save('eveningReview', value)} />
          </SettingRow>
          <SettingRow title="Notifications" description="Only send the reminders you choose.">
            <Toggle checked={settings.notifications} label="" aria-label="Notifications" onChange={(value) => save('notifications', value)} />
          </SettingRow>
        </section>
        <section className="settings-group" aria-labelledby="settings-ruben">
          <h2 id="settings-ruben">Ruben</h2>
          <SettingRow title="Response style" description="Choose how Ruben sounds in conversation.">
            <select aria-label="Response style" value={settings.responseStyle} onChange={(event) => save('responseStyle', event.target.value)}>
              <option value="calm">Calm and concise</option><option value="warm">Warm and encouraging</option><option value="direct">Direct</option>
            </select>
          </SettingRow>
        </section>
        <section className="settings-group" aria-labelledby="settings-account">
          <h2 id="settings-account"><UserRound size={16} aria-hidden="true" /> Account</h2>
          <div className="settings-row">
            <div>
              <h3>{user?.displayName || 'Google account'}</h3>
              <p>{user?.email}</p>
            </div>
            <button className="settings-sign-out" type="button" onClick={handleSignOut}>
              <LogOut size={15} aria-hidden="true" /> Sign out
            </button>
          </div>
          {accountError && <p className="settings-account-error" role="alert">{accountError}</p>}
        </section>
      </div>
    </SectionPage>
  )
}
