import { useState } from 'react'
import { ArrowLeft, Plus, Sparkles } from 'lucide-react'
import Button from '@/components/ui/Button'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import GlassPanel from '@/components/ui/GlassPanel'
import Pill from '@/components/ui/Pill'
import Skeleton from '@/components/ui/Skeleton'
import Toast from '@/components/ui/Toast'
import Toggle from '@/components/ui/Toggle'

export default function ComponentKit() {
  const [enabled, setEnabled] = useState(true)
  const [toastVisible, setToastVisible] = useState(true)
  const [toastMessage, setToastMessage] = useState('Your preferences are up to date.')

  function showToast(message) {
    setToastMessage(message)
    setToastVisible(true)
  }

  return (
    <main className="kit-page">
      <header className="kit-page__header">
        <Pill variant="live">COMPONENT REVIEW</Pill>
        <h1>Ruben UI kit</h1>
        <p>Accessible, monochrome building blocks for the app.</p>
        <a className="kit-page__back" href="/">
          <ArrowLeft size={16} aria-hidden="true" /> Back to app
        </a>
      </header>

      <section className="kit-section" aria-labelledby="tiers-title">
        <h2 id="tiers-title">GlassPanel · surface tiers</h2>
        <p className="kit-section__description">
          Only the floating tier uses backdrop blur.
        </p>
        <div className="kit-tier-grid">
          {[0, 1, 2].map((tier) => (
            <GlassPanel key={tier} tier={tier}>
              <Pill>Tier {tier}</Pill>
              <p>Surface sample</p>
            </GlassPanel>
          ))}
        </div>
      </section>

      <section className="kit-section" aria-labelledby="pills-title">
        <h2 id="pills-title">Pill</h2>
        <div className="kit-row">
          <Pill>Default</Pill>
          <Pill variant="live">Live</Pill>
          <Pill variant="muted">Muted</Pill>
          <Pill variant="error">Error</Pill>
        </div>
      </section>

      <section className="kit-section" aria-labelledby="buttons-title">
        <h2 id="buttons-title">Button</h2>
        <div className="kit-row">
          <Button onClick={() => showToast('Primary action selected.')}>Primary</Button>
          <Button variant="ghost" onClick={() => showToast('Ghost action selected.')}>
            Ghost
          </Button>
          <Button
            variant="icon"
            aria-label="Add item"
            onClick={() => showToast('Item added.')}
          >
            <Plus size={18} aria-hidden="true" />
          </Button>
        </div>
      </section>

      <section className="kit-section" aria-labelledby="toggle-title">
        <h2 id="toggle-title">Toggle</h2>
        <Toggle checked={enabled} label="Notifications" onChange={setEnabled} />
      </section>

      <section className="kit-section" aria-labelledby="skeleton-title">
        <h2 id="skeleton-title">Skeleton</h2>
        <div className="kit-stack" aria-label="Loading content preview">
          <Skeleton width="40%" height="1.25rem" />
          <Skeleton height="0.875rem" />
          <Skeleton width="72%" height="0.875rem" />
        </div>
      </section>

      <section className="kit-section" aria-labelledby="states-title">
        <h2 id="states-title">Empty and error states</h2>
        <div className="kit-tier-grid">
          <GlassPanel tier={1}>
            <EmptyState
              icon={<Sparkles size={20} />}
              title="Nothing here yet"
              description="Your next update will appear here."
              action={
                <Button variant="ghost" onClick={() => showToast('You’re all caught up.')}>
                  Refresh
                </Button>
              }
            />
          </GlassPanel>
          <GlassPanel tier={1}>
            <ErrorState
              description="Your changes are safe. Check your connection and try again."
              action={
                <Button onClick={() => showToast('Retry requested.')}>Try again</Button>
              }
            />
          </GlassPanel>
        </div>
      </section>

      <section className="kit-section" aria-labelledby="toast-title">
        <h2 id="toast-title">Toast</h2>
        {toastVisible ? (
          <Toast
            title="Settings saved"
            message={toastMessage}
            onDismiss={() => setToastVisible(false)}
          />
        ) : (
          <Button variant="ghost" onClick={() => setToastVisible(true)}>
            Show toast
          </Button>
        )}
        <Toast
          variant="error"
          title="Could not sync"
          message="Your latest changes are still on this device."
        />
      </section>
    </main>
  )
}
