import { Link } from 'react-router-dom'
import GlassPanel from '@/components/ui/GlassPanel'
import Button from '@/components/ui/Button'
import ErrorState from '@/components/ui/ErrorState'
import Skeleton from '@/components/ui/Skeleton'

export default function SectionPage({
  title,
  description,
  children,
  loading = false,
  error = null,
  onRetry,
}) {
  let content = children
  if (loading) {
    content = (
      <div className="section-page__loading" role="status" aria-label={`Loading ${title}`} aria-busy="true">
        <GlassPanel tier={1}><Skeleton height="1.5rem" /><Skeleton height="8rem" /></GlassPanel>
        <GlassPanel tier={1}><Skeleton height="1.5rem" /><Skeleton height="5rem" /></GlassPanel>
      </div>
    )
  } else if (error) {
    content = (
      <GlassPanel tier={1} className="section-page__error">
        <ErrorState
          title={`${title} couldn’t load`}
          description={error?.message ?? String(error)}
          action={onRetry && <Button variant="ghost" onClick={onRetry}>Try again</Button>}
        />
      </GlassPanel>
    )
  }

  return (
    <section className="section-page" aria-labelledby="page-title">
      <header className="section-page__header">
        <h1 id="page-title">{title}</h1>
        <p>{description}</p>
      </header>
      {content ?? (
        <GlassPanel tier={1} className="section-page__placeholder">
          <h2>This screen is ready for its next build step.</h2>
          <p>Explore the reusable components while the page takes shape.</p>
          <Link to="/kit">Open the UI kit</Link>
        </GlassPanel>
      )}
    </section>
  )
}
