import { createBrowserRouter } from 'react-router-dom'
import AppShell from '@/components/shell/AppShell'
import ProtectedRoute from './ProtectedRoute'
import Chat from '@/pages/Chat'
import ComponentKit from '@/pages/ComponentKit'
import Feed from '@/pages/Feed'
import Integrations from '@/pages/Integrations'
import Learn from '@/pages/Learn'
import Login from '@/pages/Login'
import Media from '@/pages/Media'
import Onboarding from '@/pages/Onboarding'
import Planner from '@/pages/Planner'
import RubenMode from '@/pages/RubenMode'
import Settings from '@/pages/Settings'
import StartPage from './StartPage'

export function createAppRouter() {
  return createBrowserRouter([
    { path: '/login', element: <Login /> },
    {
      path: '/',
      element: (
        <ProtectedRoute>
          <AppShell />
        </ProtectedRoute>
      ),
      children: [
        { index: true, element: <StartPage /> },
        { path: 'chat', element: <Chat /> },
        { path: 'planner', element: <Planner /> },
        { path: 'feed', element: <Feed /> },
        { path: 'learn', element: <Learn /> },
        { path: 'media', element: <Media /> },
        { path: 'integrations', element: <Integrations /> },
        { path: 'settings', element: <Settings /> },
        { path: 'ruben-mode', element: <RubenMode /> },
      ],
    },
    {
      path: '/onboarding',
      element: <ProtectedRoute><Onboarding /></ProtectedRoute>,
    },
    {
      path: '/kit',
      element: <ProtectedRoute><ComponentKit /></ProtectedRoute>,
    },
  ])
}
