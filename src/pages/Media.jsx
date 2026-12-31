import { useEffect, useState } from 'react'
import SectionPage from '@/components/shell/SectionPage'
import NowPlaying from '@/components/media/NowPlaying'
import VideoCard from '@/components/media/VideoCard'
import Button from '@/components/ui/Button'
import EmptyState from '@/components/ui/EmptyState'
import { getMedia } from '@/services/media'
import { controlSpotifyPlayback } from '@/services/spotify'

const providerLabels = { spotify: 'Spotify playback', youtube: 'YouTube picks' }

export default function Media() {
  const [playback, setPlayback] = useState(null)
  const [videos, setVideos] = useState([])
  const [providerErrors, setProviderErrors] = useState([])
  const [playbackError, setPlaybackError] = useState('')
  const [controlBusy, setControlBusy] = useState(false)
  const [error, setError] = useState(null)
  const [retry, setRetry] = useState(0)
  const [completedRetry, setCompletedRetry] = useState(-1)
  const loading = completedRetry !== retry

  useEffect(() => {
    let active = true
    getMedia()
      .then((result) => {
        if (!active) return
        setPlayback(result.playback)
        setVideos(result.videos.map((video) => ({ ...video, category: 'YOUTUBE', duration: 'VIDEO' })))
        setProviderErrors(result.errors)
        setPlaybackError('')
      })
      .catch((loadError) => {
        if (active) setError(loadError)
      })
      .finally(() => {
        if (active) setCompletedRetry(retry)
      })
    return () => {
      active = false
    }
  }, [retry])

  async function controlPlayback(control) {
    setControlBusy(true)
    setPlaybackError('')
    try {
      const result = await controlSpotifyPlayback(control)
      setPlayback({ connected: result.connected, track: result.track, playing: result.playing })
    } catch (controlError) {
      setPlaybackError(controlError.message)
    } finally {
      setControlBusy(false)
    }
  }

  function retryLoad() {
    setError(null)
    setRetry((current) => current + 1)
  }

  return (
    <SectionPage
      title="Media"
      description="Spotify playback and current YouTube picks."
      loading={loading}
      error={error}
      onRetry={retryLoad}
    >
      <div className="media-page">
        {providerErrors.length > 0 && (
          <ul className="feed-page__errors" aria-label="Unavailable media sources">
            {providerErrors.map((providerError) => (
              <li key={providerError.provider}>
                {providerLabels[providerError.provider] ?? providerError.provider}: {providerError.message}
              </li>
            ))}
          </ul>
        )}
        {providerErrors.length > 0 && (
          <Button variant="ghost" onClick={retryLoad}>Try sources again</Button>
        )}
        <NowPlaying
          playback={playback}
          error={playbackError || providerErrors.find((entry) => entry.provider === 'spotify')?.message}
          busy={controlBusy}
          onControl={controlPlayback}
        />
        <section className="media-videos" aria-labelledby="media-videos-title">
          <header className="media-videos__header">
            <div>
              <span className="media-eyebrow">A FEW GOOD PICKS</span>
              <h2 id="media-videos-title">Video picks</h2>
            </div>
            <span className="mono-number">{videos.length} PICKS</span>
          </header>
          {videos.length
            ? <div className="media-video-grid">
                {videos.map((video) => (
                  <VideoCard key={video.id} video={video} />
                ))}
              </div>
            : <EmptyState
                title="No video picks are available"
                description={providerErrors.some((entry) => entry.provider === 'youtube')
                  ? 'Check YouTube status in Integrations, then try again.'
                  : 'There are no current recommendations to show.'}
              />}
        </section>
      </div>
    </SectionPage>
  )
}
