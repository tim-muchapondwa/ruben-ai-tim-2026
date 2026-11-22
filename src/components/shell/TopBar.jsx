import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Command, Moon, Settings, Sun } from 'lucide-react'
import GlassPanel from '@/components/ui/GlassPanel'
import NotificationCenter from './NotificationCenter'
import { useSettingsStore } from '@/store/settingsStore'
import { useUIStore } from '@/store/uiStore'
import { getNextEvent } from '@/lib/mockData'

function formatTime(date) {
  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export default function TopBar() {
  const [now, setNow] = useState(() => new Date())
  const theme = useSettingsStore((state) => state.theme)
  const toggleTheme = useSettingsStore((state) => state.toggleTheme)
  const toggleCommand = useUIStore((state) => state.toggleCommand)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  const ThemeIcon = theme === 'dark' ? Sun : Moon
  const nextEvent = getNextEvent(now)

  return (
    <GlassPanel as="header" tier={2} className="shell-topbar">
      <Link className="shell-brand" to="/" aria-label="Ruben home">
        RUBEN
      </Link>

      <div className="shell-context" aria-label="Current time and next event">
        <span className="shell-context__pill">
          <time dateTime={now.toISOString()}>{formatTime(now)}</time>
        </span>
        <span className="shell-context__pill shell-context__event">
          <span className="shell-context__dot" aria-hidden="true" />
          <span className="shell-context__event-full">
            {nextEvent
              ? `${nextEvent.time} · ${nextEvent.title}`
              : 'NO NEXT EVENT'}
          </span>
          <span className="shell-context__event-short">
            {nextEvent?.title ?? 'NEXT · NONE'}
          </span>
        </span>
      </div>

      <div className="shell-actions">
        <button
          className="shell-icon-button shell-command-trigger"
          type="button"
          aria-label="Open command bar"
          onClick={toggleCommand}
        >
          <Command size={17} aria-hidden="true" />
          <kbd>Ctrl K</kbd>
        </button>
        <NotificationCenter />
        <button
          className="shell-icon-button"
          type="button"
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          onClick={toggleTheme}
        >
          <ThemeIcon size={17} aria-hidden="true" />
        </button>
        <Link
          className="shell-icon-button"
          to="/settings"
          aria-label="Settings"
        >
          <span className="sr-only">Settings</span>
          <Settings size={17} aria-hidden="true" />
        </Link>
      </div>
    </GlassPanel>
  )
}
