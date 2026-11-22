import { useState } from 'react'
import { CalendarDays, Check, Circle, Music2, PlaySquare, Trophy, Unplug } from 'lucide-react'
import SectionPage from '@/components/shell/SectionPage'
import Button from '@/components/ui/Button'
import GlassPanel from '@/components/ui/GlassPanel'
import EmptyState from '@/components/ui/EmptyState'
import Pill from '@/components/ui/Pill'
import { integrationsMockData } from '@/lib/mockData'

const icons = { calendar: CalendarDays, spotify: Music2, youtube: PlaySquare, football: Trophy }

export default function Integrations({ loading = false, error = null, onRetry }) {
  const [integrations, setIntegrations] = useState(integrationsMockData)
  const [confirming, setConfirming] = useState(null)

  function updateConnection(id, connected) {
    setIntegrations((current) => current.map((item) => item.id === id ? { ...item, connected } : item))
    setConfirming(null)
  }

  return (
    <SectionPage title="Integrations" description="Connect the services you want Ruben to work with." loading={loading} error={error} onRetry={onRetry}>
      <div className="integrations-page">
        <p className="integrations-page__note">Preview only: connection buttons update these mock statuses; no service is contacted.</p>
        {integrations.length === 0 && <EmptyState title="No integrations available" description="Try again later to see available connections." />}
        {integrations.map((integration) => {
          const Icon = icons[integration.id] ?? Circle
          return (
            <GlassPanel tier={1} className="integration-card" key={integration.id}>
              <div className="integration-card__icon"><Icon size={20} aria-hidden="true" /></div>
              <div className="integration-card__body">
                <div className="integration-card__title">
                  <h2>{integration.name}</h2>
                  <Pill variant={integration.connected ? 'live' : 'muted'}>
                    {integration.connected ? 'CONNECTED' : 'NOT CONNECTED'}
                  </Pill>
                </div>
                <p>{integration.permission}</p>
                {confirming === integration.id && (
                  <div className="integration-confirm" role="group" aria-label={`Confirm disconnect ${integration.name}`}>
                    <p>Disconnect {integration.name}? Ruben will no longer use this access.</p>
                    <Button variant="primary" onClick={() => updateConnection(integration.id, false)}>
                      <Unplug size={14} aria-hidden="true" /> Disconnect
                    </Button>
                    <Button variant="ghost" onClick={() => setConfirming(null)}>Keep connected</Button>
                  </div>
                )}
              </div>
              {integration.connected
                ? confirming !== integration.id && (
                    <Button variant="ghost" onClick={() => setConfirming(integration.id)}>
                      <Unplug size={14} aria-hidden="true" /> Disconnect
                    </Button>
                  )
                : <Button variant="ghost" onClick={() => updateConnection(integration.id, true)}>
                    <Check size={14} aria-hidden="true" /> Connect
                  </Button>}
            </GlassPanel>
          )
        })}
      </div>
    </SectionPage>
  )
}
