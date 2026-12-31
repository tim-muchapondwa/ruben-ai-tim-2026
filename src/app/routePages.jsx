import { lazy, Suspense } from 'react'
import Skeleton from '@/components/ui/Skeleton'

export const Chat = lazy(() => import('@/pages/Chat'))
export const ComponentKit = lazy(() => import('@/pages/ComponentKit'))
export const Feed = lazy(() => import('@/pages/Feed'))
export const Integrations = lazy(() => import('@/pages/Integrations'))
export const Learn = lazy(() => import('@/pages/Learn'))
export const Login = lazy(() => import('@/pages/Login'))
export const Media = lazy(() => import('@/pages/Media'))
export const Offline = lazy(() => import('@/pages/Offline'))
export const Onboarding = lazy(() => import('@/pages/Onboarding'))
export const Planner = lazy(() => import('@/pages/Planner'))
export const RubenMode = lazy(() => import('@/pages/RubenMode'))
export const Settings = lazy(() => import('@/pages/Settings'))
export const StartPage = lazy(() => import('./StartPage'))

export default function RoutePage({ component: Page }) {
  return (
    <Suspense fallback={(
      <div className="route-loading" role="status" aria-label="Loading page" aria-busy="true">
        <Skeleton width="12rem" height="1rem" />
      </div>
    )}>
      <Page />
    </Suspense>
  )
}
