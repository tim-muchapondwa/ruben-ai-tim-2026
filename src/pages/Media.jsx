import { useState } from 'react'
import SectionPage from '@/components/shell/SectionPage'
import NowPlaying from '@/components/media/NowPlaying'
import VideoCard from '@/components/media/VideoCard'
import EmptyState from '@/components/ui/EmptyState'
import { mediaMockData } from '@/lib/mockData'

export default function Media({ loading = false, error = null, onRetry }) {
  const [savedVideos, setSavedVideos] = useState([])

  function toggleSaved(id) {
    setSavedVideos((current) => current.includes(id)
      ? current.filter((savedId) => savedId !== id)
      : [...current, id])
  }

  return (
    <SectionPage title="Media" description="Pick up where you left off." loading={loading} error={error} onRetry={onRetry}>
      <div className="media-page">
        <NowPlaying track={mediaMockData.track} />
        <section className="media-videos" aria-labelledby="media-videos-title">
          <header className="media-videos__header">
            <div>
              <span className="media-eyebrow">A FEW GOOD PICKS</span>
              <h2 id="media-videos-title">Videos for later</h2>
            </div>
            <span className="mono-number">{mediaMockData.videos.length} PICKS</span>
          </header>
          {mediaMockData.videos.length
            ? <div className="media-video-grid">
                {mediaMockData.videos.map((video) => (
                  <VideoCard
                    key={video.id}
                    video={video}
                    saved={savedVideos.includes(video.id)}
                    onSave={() => toggleSaved(video.id)}
                  />
                ))}
              </div>
            : <EmptyState title="No picks just yet" description="Your next recommendation will land here." />}
        </section>
      </div>
    </SectionPage>
  )
}
