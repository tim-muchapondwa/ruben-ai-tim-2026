import { withFeedCache } from './cache.js'

const query = `
  query UpcomingAnime($now: Int!) {
    Page(page: 1, perPage: 12) {
      airingSchedules(airingAt_greater: $now, sort: TIME) {
        airingAt
        episode
        media {
          id
          title { english romaji }
          siteUrl
        }
      }
    }
  }
`

async function loadUpcoming() {
  const response = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables: { now: Math.floor(Date.now() / 1000) } }),
    signal: AbortSignal.timeout(10_000),
  })
  const body = await response.json()
  if (!response.ok || body.errors?.length) {
    throw new Error(`AniList request failed: ${body.errors?.[0]?.message || response.statusText}.`)
  }

  return (body.data?.Page?.airingSchedules ?? []).map((schedule) => ({
    id: `anilist-${schedule.media.id}-${schedule.episode}`,
    type: 'culture',
    title: schedule.media.title.english || schedule.media.title.romaji || 'Untitled anime',
    detail: `Episode ${schedule.episode} · ${new Date(schedule.airingAt * 1000).toLocaleString('en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Africa/Johannesburg',
    })}`,
    url: schedule.media.siteUrl,
    reason: 'Upcoming release information from AniList.',
  }))
}

export function getAniListData(db) {
  const cacheKey = new Date().toISOString().slice(0, 13)
  return withFeedCache(db, '_public', 'anilist', cacheKey, loadUpcoming)
}
