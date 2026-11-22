import { useCallback, useEffect } from 'react'
import { AnimatePresence, motion, MotionConfig } from 'framer-motion'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import CommandBar from './CommandBar'
import Dock from './Dock'
import TopBar from './TopBar'
import { useSettingsStore } from '@/store/settingsStore'
import { useHotkeys } from '@/hooks/useHotkeys'

export default function AppShell() {
  const location = useLocation()
  const navigate = useNavigate()
  const theme = useSettingsStore((state) => state.theme)
  const isRubenMode = location.pathname === '/ruben-mode'
  const navigateTo = useCallback((path) => navigate(path), [navigate])

  useHotkeys({ onNavigate: navigateTo })

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell">
        {!isRubenMode && <TopBar />}
        <AnimatePresence mode="wait" initial={false}>
          <motion.main
            key={location.pathname}
            className={`shell-content${isRubenMode ? ' shell-content--ruben-mode' : ''}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
          >
            <Outlet />
          </motion.main>
        </AnimatePresence>
        {!isRubenMode && <Dock />}
        {!isRubenMode && <CommandBar />}
      </div>
    </MotionConfig>
  )
}
