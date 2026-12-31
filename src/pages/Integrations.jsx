import { useEffect, useState } from 'react'
import { CalendarDays, Clapperboard, Music2, PlaySquare, Trophy } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import SectionPage from '@/components/shell/SectionPage'
import IntegrationCard from '@/components/integrations/IntegrationCard'
import Button from '@/components/ui/Button'
import { connectGoogleCalendar, disconnectGoogleCalendar, getGoogleCalendarStatus } from '@/services/calendar'
import { getIntegrationStatus } from '@/services/liveData'
import { connectSpotify, disconnectSpotify } from '@/services/spotify'

const icons = {
  calendar: CalendarDays,
  spotify: Music2,
  youtube: PlaySquare,
  football: Trophy,
  anilist: Clapperboard,
}

function providerIntegration(id, name, permission, status, statusVariant, options = {}) {
  return {
    id,
    name,
    permission,
    status,
    statusVariant,
    ...options,
  }
}

export default function Integrations() {
  const [calendarConnected, setCalendarConnected] = useState(false)
  const [providerStatus, setProviderStatus] = useState(null)
  const [calendarError, setCalendarError] = useState('')
  const [providerError, setProviderError] = useState('')
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const [actionBusy, setActionBusy] = useState('')
  const [confirming, setConfirming] = useState('')
  const [retry, setRetry] = useState(0)
  const [completedStatusRetry, setCompletedStatusRetry] = useState(-1)
  const statusLoading = completedStatusRetry !== retry
  const [searchParams] = useSearchParams()
  const calendarResult = searchParams.get('calendar')
  const spotifyResult = searchParams.get('spotify')

  useEffect(() => {
    let active = true
    Promise.allSettled([getGoogleCalendarStatus(), getIntegrationStatus()])
      .then(([calendarResult, providerResult]) => {
        if (!active) return
        if (calendarResult.status === 'fulfilled') {
          setCalendarConnected(Boolean(calendarResult.value.connected))
        } else {
          setCalendarError(calendarResult.reason.message)
        }
        if (providerResult.status === 'fulfilled') {
          setProviderStatus(providerResult.value)
        } else {
          setProviderError(providerResult.reason.message)
        }
      })
      .finally(() => {
        if (active) setCompletedStatusRetry(retry)
      })
    return () => {
      active = false
    }
  }, [retry])

  const callbackNotice = calendarResult
    ? calendarResult === 'connected'
      ? 'Google Calendar is connected.'
      : 'Google Calendar connection was not completed.'
    : spotifyResult
      ? spotifyResult === 'connected'
        ? 'Spotify is connected.'
        : 'Spotify connection was not completed.'
      : ''

  const unavailable = (message) => statusLoading
    ? ['CHECKING', 'muted']
    : message ? ['STATUS UNAVAILABLE', 'error'] : ['NOT CONFIGURED', 'muted']

  const integrations = [
    providerIntegration(
      'calendar',
      'Google Calendar',
      'Read upcoming events. Ruben only creates events after you confirm in chat.',
      statusLoading ? 'CHECKING' : calendarError ? 'STATUS UNAVAILABLE' : calendarConnected ? 'CONNECTED' : 'NOT CONNECTED',
      calendarError ? 'error' : calendarConnected ? 'live' : 'muted',
      {
        icon: icons.calendar,
        action: calendarConnected ? 'disconnect' : 'connect',
        loading: statusLoading || Boolean(calendarError),
      },
    ),
    providerIntegration(
      'spotify',
      'Spotify',
      'See what is playing and use basic playback controls. Playback controls need Spotify Premium and an active device.',
      statusLoading ? 'CHECKING' : providerStatus?.spotify?.connected ? 'CONNECTED'
        : providerStatus?.spotify?.configured ? 'NOT CONNECTED' : unavailable(providerError)[0],
      providerStatus?.spotify?.connected ? 'live' : providerError ? 'error' : 'muted',
      {
        icon: icons.spotify,
        action: providerStatus?.spotify?.connected ? 'disconnect'
          : providerStatus?.spotify?.configured ? 'connect' : '',
        loading: statusLoading,
        setupHint: providerStatus && !providerStatus.spotify?.configured
          ? 'Configure SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in Firebase Functions.'
          : '',
      },
    ),
    providerIntegration(
      'football',
      'Football scores',
      'Show current scores and fixtures from football-data.org.',
      statusLoading ? 'CHECKING' : providerStatus?.football?.configured ? 'CONFIGURED' : unavailable(providerError)[0],
      providerStatus?.football?.configured ? 'live' : providerError ? 'error' : 'muted',
      {
        icon: icons.football,
        setupHint: providerStatus && !providerStatus.football?.configured
          ? 'Configure FOOTBALL_DATA_API_KEY in Firebase Functions.'
          : '',
      },
    ),
    providerIntegration(
      'anilist',
      'AniList',
      'Show upcoming anime episode releases from public AniList data.',
      statusLoading ? 'CHECKING' : providerStatus?.anilist?.available ? 'AVAILABLE' : unavailable(providerError)[0],
      providerStatus?.anilist?.available ? 'live' : providerError ? 'error' : 'muted',
      { icon: icons.anilist },
    ),
    providerIntegration(
      'youtube',
      'YouTube',
      'Find current science, technology, design, and culture videos.',
      statusLoading ? 'CHECKING' : providerStatus?.youtube?.configured ? 'CONFIGURED' : unavailable(providerError)[0],
      providerStatus?.youtube?.configured ? 'live' : providerError ? 'error' : 'muted',
      {
        icon: icons.youtube,
        setupHint: providerStatus && !providerStatus.youtube?.configured
          ? 'Configure YOUTUBE_API_KEY in Firebase Functions.'
          : '',
      },
    ),
  ]

  async function connect(id) {
    setActionError('')
    setActionBusy(id)
    try {
      if (id === 'calendar') await connectGoogleCalendar()
      if (id === 'spotify') await connectSpotify()
    } catch (error) {
      setActionError(error.message)
      setActionBusy('')
    }
  }

  function retryStatus() {
    setCalendarError('')
    setProviderError('')
    setRetry((current) => current + 1)
  }

  async function disconnect(id) {
    setActionError('')
    setActionBusy(id)
    try {
      if (id === 'calendar') {
        const result = await disconnectGoogleCalendar()
        setCalendarConnected(false)
        if (result.warning) setNotice(result.warning)
      } else {
        await disconnectSpotify()
        setProviderStatus((current) => ({
          ...current,
          spotify: { ...current.spotify, connected: false },
        }))
      }
      setConfirming('')
    } catch (error) {
      setActionError(error.message)
    } finally {
      setActionBusy('')
    }
  }

  return (
    <SectionPage title="Integrations" description="Connect the services you want Ruben to work with.">
      <div className="integrations-page">
        <p className="integrations-page__note">Provider keys and OAuth refresh tokens stay on the server. AniList uses public data.</p>
        {(calendarError || providerError) && (
          <div className="integrations-page__error" role="alert">
            <p>{calendarError || providerError}</p>
            <Button variant="ghost" onClick={retryStatus}>Check again</Button>
          </div>
        )}
        {actionError && <p className="integrations-page__error" role="alert">{actionError}</p>}
        {(notice || callbackNotice) && (
          <p className="integrations-page__notice" role="status">{notice || callbackNotice}</p>
        )}
        {integrations.map((integration) => (
          <IntegrationCard
            key={integration.id}
            integration={integration}
            confirming={confirming === integration.id}
            busy={actionBusy === integration.id}
            onConnect={() => connect(integration.id)}
            onRequestDisconnect={() => setConfirming(integration.id)}
            onConfirmDisconnect={() => disconnect(integration.id)}
            onCancelDisconnect={() => setConfirming('')}
          />
        ))}
      </div>
    </SectionPage>
  )
}
