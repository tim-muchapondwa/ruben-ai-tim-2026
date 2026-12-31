import { withFeedCache } from './cache.js'

function utcDateKey(date) {
  return date.toISOString().slice(0, 10)
}

function getDateRange() {
  const from = new Date()
  from.setUTCHours(0, 0, 0, 0)
  const to = new Date(from)
  to.setUTCDate(to.getUTCDate() + 8)
  return { dateFrom: utcDateKey(from), dateTo: utcDateKey(to) }
}

async function loadMatches(apiKey, { dateFrom, dateTo }) {
  if (!apiKey) throw new Error('Football scores are not configured on the server.')
  const query = new URLSearchParams({ dateFrom, dateTo })
  const response = await fetch(`https://api.football-data.org/v4/matches?${query}`, {
    headers: { 'X-Auth-Token': apiKey },
    signal: AbortSignal.timeout(10_000),
  })
  const body = await response.json()
  if (!response.ok) {
    throw new Error(`Football data request failed (${response.status}): ${body.message || response.statusText}.`)
  }

  return (body.matches ?? []).map((match) => {
    const live = ['IN_PLAY', 'PAUSED'].includes(match.status)
    const home = match.score?.fullTime?.home
    const away = match.score?.fullTime?.away
    const localDate = new Date(match.utcDate)
    return {
      id: `football-${match.id}`,
      type: 'sports',
      title: `${match.homeTeam?.name ?? 'Home'} vs. ${match.awayTeam?.name ?? 'Away'}`,
      detail: `${match.competition?.name ?? 'Football'} · ${localDate.toLocaleString('en-GB', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Africa/Johannesburg',
      })}`,
      score: home == null || away == null ? '–' : `${home} – ${away}`,
      minute: Number.isFinite(match.minute) ? match.minute : null,
      live,
      status: match.status,
      url: 'https://www.football-data.org/',
      reason: 'Fixtures and scores from football-data.org.',
    }
  })
}

export function getFootballData(db, apiKey) {
  const range = getDateRange()
  return withFeedCache(
    db,
    '_public',
    'football',
    `${range.dateFrom}:${range.dateTo}`,
    () => loadMatches(apiKey, range),
  )
}
