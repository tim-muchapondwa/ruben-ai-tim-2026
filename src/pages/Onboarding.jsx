import { useState } from 'react'
import { ArrowLeft, ArrowRight, CalendarDays, Check, Bell } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Orb from '@/components/orb/Orb'
import Button from '@/components/ui/Button'
import GlassPanel from '@/components/ui/GlassPanel'
import SectionPage from '@/components/shell/SectionPage'
import { useOrbStore } from '@/store/orbStore'

const stepNames = ['A calmer start', 'Make it yours', 'Choose what to connect']

export default function Onboarding() {
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [pendingPermission, setPendingPermission] = useState(null)
  const [granted, setGranted] = useState([])
  const navigate = useNavigate()
  const setOrbState = useOrbStore((state) => state.setState)

  function next() {
    if (step === 0) setOrbState('speaking')
    if (step < 2) setStep((current) => current + 1)
    else navigate('/')
  }

  function allowPermission() {
    setGranted((current) => [...current, pendingPermission])
    setPendingPermission(null)
  }

  return (
    <SectionPage title="Welcome" description="A few thoughtful steps to get your space ready.">
      <GlassPanel tier={1} className="onboarding-card">
        <div className="onboarding-card__progress" aria-label={`Step ${step + 1} of 3`}>
          {stepNames.map((label, index) => (
            <span key={label} className={index <= step ? 'is-current' : ''} aria-hidden="true" />
          ))}
        </div>
        <p className="auth-eyebrow">STEP {step + 1} OF 3</p>
        {step === 0 && (
          <div className="onboarding-welcome">
            <Orb size={160} showDevControls={false} statusVisuallyHidden />
            <h2>A little more room to think.</h2>
            <p>Ruben helps you keep the important things in view, without making more noise.</p>
          </div>
        )}
        {step === 1 && (
          <div className="onboarding-profile">
            <h2>What should Ruben call you?</h2>
            <label htmlFor="onboarding-name">Your name <span>(optional)</span></label>
            <input id="onboarding-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Name" autoComplete="given-name" />
            <p>Start with a simple routine. You can change everything later in Settings.</p>
          </div>
        )}
        {step === 2 && (
          <div className="onboarding-permissions">
            <h2>Connect only what helps.</h2>
            <p>These are demo choices only. No account or browser permission is requested; you can skip this step.</p>
            <PermissionOption
              icon={<CalendarDays size={18} />}
              title="Calendar"
              description="Read events and add new events when you ask."
              granted={granted.includes('calendar')}
              pending={pendingPermission === 'calendar'}
              onChoose={() => setPendingPermission('calendar')}
              onAllow={allowPermission}
              onCancel={() => setPendingPermission(null)}
            />
            <PermissionOption
              icon={<Bell size={18} />}
              title="Reminders"
              description="Show reminders only when you turn them on."
              granted={granted.includes('reminders')}
              pending={pendingPermission === 'reminders'}
              onChoose={() => setPendingPermission('reminders')}
              onAllow={allowPermission}
              onCancel={() => setPendingPermission(null)}
            />
          </div>
        )}
        <div className="onboarding-card__actions">
          {step > 0 && <Button variant="ghost" onClick={() => setStep((current) => current - 1)}><ArrowLeft size={15} /> Back</Button>}
          <Button onClick={next}>{step === 2 ? 'Finish setup' : 'Continue'} <ArrowRight size={15} /></Button>
        </div>
      </GlassPanel>
    </SectionPage>
  )
}

function PermissionOption({ icon, title, description, granted, pending, onChoose, onAllow, onCancel }) {
  return (
    <div className="permission-option">
      <div className="permission-option__icon" aria-hidden="true">{icon}</div>
      <div className="permission-option__content">
        <h3>{title}</h3><p>{description}</p>
        {pending && (
          <div className="permission-option__confirm" role="group" aria-label={`Confirm ${title} permission`}>
            <p>Enable this mock permission for the demo?</p>
            <Button variant="primary" onClick={onAllow}>Enable for demo</Button>
            <Button variant="ghost" onClick={onCancel}>Not now</Button>
          </div>
        )}
      </div>
      <Button variant="ghost" onClick={onChoose} disabled={granted || pending}>
        {granted ? <><Check size={14} /> Enabled</> : pending ? 'Choose below' : 'Choose'}
      </Button>
    </div>
  )
}
