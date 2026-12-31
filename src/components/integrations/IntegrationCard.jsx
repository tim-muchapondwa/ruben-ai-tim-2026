import { Check, Unplug } from 'lucide-react'
import Button from '@/components/ui/Button'
import GlassPanel from '@/components/ui/GlassPanel'
import Pill from '@/components/ui/Pill'

export default function IntegrationCard({
  integration,
  confirming,
  busy,
  onConnect,
  onRequestDisconnect,
  onConfirmDisconnect,
  onCancelDisconnect,
}) {
  const Icon = integration.icon

  return (
    <GlassPanel tier={1} className="integration-card">
      <div className="integration-card__icon"><Icon size={20} aria-hidden="true" /></div>
      <div className="integration-card__body">
        <div className="integration-card__title">
          <h2>{integration.name}</h2>
          <Pill variant={integration.statusVariant}>{integration.status}</Pill>
        </div>
        <p>{integration.permission}</p>
        {integration.setupHint && <p className="integration-card__hint">{integration.setupHint}</p>}
        {confirming && (
          <div className="integration-confirm" role="group" aria-label={`Confirm disconnect ${integration.name}`}>
            <p>Disconnect {integration.name}? Ruben will no longer use this access.</p>
            <Button variant="primary" disabled={busy || integration.loading} onClick={onConfirmDisconnect}>
              <Unplug size={14} aria-hidden="true" /> Disconnect
            </Button>
            <Button variant="ghost" disabled={busy || integration.loading} onClick={onCancelDisconnect}>Keep connected</Button>
          </div>
        )}
      </div>
      {integration.action === 'connect' && (
        <Button variant="ghost" disabled={busy || integration.loading} onClick={onConnect}>
          <Check size={14} aria-hidden="true" /> Connect
        </Button>
      )}
      {integration.action === 'disconnect' && !confirming && (
        <Button variant="ghost" disabled={busy || integration.loading} onClick={onRequestDisconnect}>
          <Unplug size={14} aria-hidden="true" /> Disconnect
        </Button>
      )}
    </GlassPanel>
  )
}
