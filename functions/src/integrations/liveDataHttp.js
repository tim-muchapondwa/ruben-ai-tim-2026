import { getFirestore } from 'firebase-admin/firestore'
import { defineSecret } from 'firebase-functions/params'
import { onRequest } from 'firebase-functions/v2/https'
import { getAniListData } from './anilist.js'
import { getFootballData } from './football.js'
import { getSpotifyStatus, readSpotifyPlayback } from './spotify.js'
import { getYouTubePicks } from './youtube.js'
import { authenticateRequest } from './httpAuth.js'

const footballApiKey = defineSecret('FOOTBALL_DATA_API_KEY')
const youtubeApiKey = defineSecret('YOUTUBE_API_KEY')
const spotifyClientId = defineSecret('SPOTIFY_CLIENT_ID')
const spotifyClientSecret = defineSecret('SPOTIFY_CLIENT_SECRET')

function settleProvider(provider, promise) {
  return promise.then(
    (value) => ({ provider, value }),
    (error) => ({ provider, error: error.message || `${provider} is unavailable.` }),
  )
}

function collectResults(results) {
  return results.reduce((output, result) => {
    if (result.error) output.errors.push({ provider: result.provider, message: result.error })
    else output.values[result.provider] = result.value
    return output
  }, { values: {}, errors: [] })
}

export const liveData = onRequest(
  {
    cors: true,
    region: 'us-central1',
    secrets: [footballApiKey, youtubeApiKey, spotifyClientId, spotifyClientSecret],
  },
  async (request, response) => {
    if (request.method !== 'POST') {
      response.set('Allow', 'POST').status(405).json({ error: 'Use POST to request live data.' })
      return
    }
    const user = await authenticateRequest(request, response, 'live data')
    if (!user) return

    const db = getFirestore()
    try {
      const { action } = request.body ?? {}
      if (action === 'status') {
        const spotify = await getSpotifyStatus(db, user.uid)
        response.json({
          football: { configured: Boolean(footballApiKey.value()) },
          anilist: { available: true },
          youtube: { configured: Boolean(youtubeApiKey.value()) },
          spotify: {
            ...spotify,
            configured: Boolean(spotifyClientId.value() && spotifyClientSecret.value()),
          },
        })
        return
      }

      if (action === 'feed') {
        const settled = await Promise.all([
          settleProvider('football', getFootballData(db, footballApiKey.value())),
          settleProvider('anilist', getAniListData(db)),
          settleProvider('youtube', getYouTubePicks(db, youtubeApiKey.value())),
        ])
        const { values, errors } = collectResults(settled)
        response.json({
          items: [...(values.football ?? []), ...(values.anilist ?? []), ...(values.youtube ?? [])],
          errors,
        })
        return
      }

      if (action === 'media') {
        const settled = await Promise.all([
          settleProvider('spotify', readSpotifyPlayback(
            db,
            user.uid,
            spotifyClientId.value(),
            spotifyClientSecret.value(),
          )),
          settleProvider('youtube', getYouTubePicks(db, youtubeApiKey.value())),
        ])
        const { values, errors } = collectResults(settled)
        response.json({ playback: values.spotify ?? null, videos: values.youtube ?? [], errors })
        return
      }

      response.status(400).json({ error: 'Unknown live data action.' })
    } catch (error) {
      console.error('Live data request failed.', error)
      response.status(500).json({ error: error.message || 'Live data is unavailable.' })
    }
  },
)
