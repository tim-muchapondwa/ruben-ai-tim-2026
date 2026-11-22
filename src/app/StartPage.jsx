import { Navigate } from 'react-router-dom'
import Home from '@/pages/Home'
import { useSettingsStore } from '@/store/settingsStore'

export default function StartPage() {
  const startPage = useSettingsStore((state) => state.startPage)
  const destination = ['chat', 'planner'].includes(startPage) ? `/${startPage}` : null
  return destination ? <Navigate to={destination} replace /> : <Home />
}
