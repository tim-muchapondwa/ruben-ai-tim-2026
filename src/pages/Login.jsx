import { useState } from 'react'
import { LoaderCircle, LogIn } from 'lucide-react'
import { Navigate, useLocation } from 'react-router-dom'
import Button from '@/components/ui/Button'
import GlassPanel from '@/components/ui/GlassPanel'
import SectionPage from '@/components/shell/SectionPage'
import ErrorState from '@/components/ui/ErrorState'
import { useAuth } from '@/hooks/useAuth'

export default function Login() {
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { user, loading, error: configurationError, signInWithGoogle } = useAuth()
  const location = useLocation()
  const destination = location.state?.from?.pathname ?? '/'

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await signInWithGoogle()
    } catch (signInError) {
      setError(signInError.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (!loading && user) return <Navigate to={destination} replace />

  return (
    <SectionPage title="Sign in" description="Your Ruben space starts here.">
      <GlassPanel tier={1} className="auth-card">
        <span className="auth-eyebrow">YOUR SPACE, YOUR PACE</span>
        <h2>Welcome back.</h2>
        <p>Sign in with Google to keep your tasks and timetable private to your account.</p>
        <form onSubmit={handleSubmit}>
          <Button type="submit" disabled={submitting || Boolean(configurationError)}>
            {submitting ? <LoaderCircle size={16} className="auth-card__spinner" aria-hidden="true" /> : <LogIn size={16} aria-hidden="true" />}
            {submitting ? 'Signing in…' : 'Continue with Google'}
          </Button>
        </form>
        {configurationError && <ErrorState title="Firebase configuration needed" description={configurationError} />}
        {error && <ErrorState title="Google sign-in failed" description={error} />}
      </GlassPanel>
    </SectionPage>
  )
}
