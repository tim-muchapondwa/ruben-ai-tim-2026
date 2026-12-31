import { withFeedCache } from './cache.js'

async function loadPicks(apiKey) {
  if (!apiKey) throw new Error('YouTube recommendations are not configured on the server.')
  const query = new URLSearchParams({
    part: 'snippet',
    type: 'video',
    maxResults: '9',
    order: 'relevance',
    safeSearch: 'moderate',
    q: 'science technology design culture',
  })
  const response = await fetch(`https://youtube.googleapis.com/youtube/v3/search?${query}`, {
    headers: { 'X-Goog-Api-Key': apiKey },
    signal: AbortSignal.timeout(10_000),
  })
  const body = await response.json()
  if (!response.ok) {
    const reason = body.error?.errors?.[0]?.reason || response.statusText
    throw new Error(`YouTube Data API request failed (${response.status}): ${reason}.`)
  }

  return (body.items ?? [])
    .filter((item) => item.id?.videoId)
    .map((item) => ({
      id: `youtube-${item.id.videoId}`,
      videoId: item.id.videoId,
      type: 'learning',
      title: item.snippet.title,
      detail: item.snippet.description
        ? `${item.snippet.description.slice(0, 180)}${item.snippet.description.length > 180 ? '…' : ''}`
        : 'A recommended YouTube video.',
      channel: item.snippet.channelTitle || 'YouTube',
      thumbnail: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url || '',
      publishedAt: item.snippet.publishedAt,
      url: `https://www.youtube.com/watch?v=${encodeURIComponent(item.id.videoId)}`,
      reason: 'A current YouTube pick.',
    }))
}

export function getYouTubePicks(db, apiKey) {
  return withFeedCache(db, '_public', 'youtube', 'science-technology-design-culture', () => loadPicks(apiKey))
}
