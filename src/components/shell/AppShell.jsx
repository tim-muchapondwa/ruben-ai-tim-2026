import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import Dock from './Dock'
import TopBar from './TopBar'
import { useSettingsStore } from '@/store/settingsStore'
import { useHotkeys } from '@/hooks/useHotkeys'
import { useUIStore } from '@/store/uiStore'

const CommandBar = lazy(() => import('./CommandBar'))

export default function AppShell() {
  const location = useLocation()
  const navigate = useNavigate()
  const [isOnline, setIsOnline] = useState(() => navigator.onLine)
  const lastOnlinePath = useRef('/planner')
  const theme = useSettingsStore((state) => state.theme)
  const commandOpen = useUIStore((state) => state.commandOpen)
  const isRubenMode = location.pathname === '/ruben-mode'
  const navigateTo = useCallback((path) => navigate(path), [navigate])

  useHotkeys({ onNavigate: navigateTo })

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    const updateConnection = () => setIsOnline(navigator.onLine)
    window.addEventListener('online', updateConnection)
    window.addEventListener('offline', updateConnection)
    return () => {
      window.removeEventListener('online', updateConnection)
      window.removeEventListener('offline', updateConnection)
    }
  }, [])

  useEffect(() => {
    if (!isOnline && location.pathname !== '/offline') {
      lastOnlinePath.current = `${location.pathname}${location.search}`
      navigate('/offline', { replace: true })
    } else if (isOnline && location.pathname === '/offline') {
      navigate(lastOnlinePath.current || '/planner', { replace: true })
    }
  }, [isOnline, location.pathname, location.search, navigate])

  return (
    <div className="app-shell">
      <a className="shell-skip-link" href="#main-content">Skip to main content</a>
      {!isRubenMode && isOnline && <TopBar />}
      <main
        key={location.pathname}
        className={`shell-content${isRubenMode ? ' shell-content--ruben-mode' : ''}`}
        id="main-content"
        tabIndex={-1}
      >
        <Outlet />
      </main>
      {!isRubenMode && isOnline && <Dock />}
      {commandOpen && isOnline && (
        <Suspense fallback={null}>
          <CommandBar />
        </Suspense>
      )}
    </div>
  )
}
