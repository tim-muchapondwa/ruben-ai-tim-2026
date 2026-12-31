import { createBrowserRouter } from 'react-router-dom'
import AppShell from '@/components/shell/AppShell'
import ProtectedRoute from './ProtectedRoute'
import RoutePage, {
  Chat,
  ComponentKit,
  Feed,
  Integrations,
  Learn,
  Login,
  Media,
  Offline,
  Onboarding,
  Planner,
  RubenMode,
  Settings,
  StartPage,
} from './routePages'

export function createAppRouter() {
  return createBrowserRouter([
    { path: '/login', element: <RoutePage component={Login} /> },
    {
      path: '/',
      element: (
        <ProtectedRoute>
          <AppShell />
        </ProtectedRoute>
      ),
      children: [
        { index: true, element: <RoutePage component={StartPage} /> },
        { path: 'chat', element: <RoutePage component={Chat} /> },
        { path: 'planner', element: <RoutePage component={Planner} /> },
        { path: 'feed', element: <RoutePage component={Feed} /> },
        { path: 'learn', element: <RoutePage component={Learn} /> },
        { path: 'media', element: <RoutePage component={Media} /> },
        { path: 'integrations', element: <RoutePage component={Integrations} /> },
        { path: 'settings', element: <RoutePage component={Settings} /> },
        { path: 'ruben-mode', element: <RoutePage component={RubenMode} /> },
        { path: 'offline', element: <RoutePage component={Offline} /> },
      ],
    },
    {
      path: '/onboarding',
      element: <ProtectedRoute><RoutePage component={Onboarding} /></ProtectedRoute>,
    },
    {
      path: '/kit',
      element: <ProtectedRoute><RoutePage component={ComponentKit} /></ProtectedRoute>,
    },
  ])
}
