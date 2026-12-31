import process from 'node:process'
import { getFirestore } from 'firebase-admin/firestore'
import { defineSecret, defineString } from 'firebase-functions/params'
import { onRequest } from 'firebase-functions/v2/https'
import {
  completeSpotifyAuthorization,
  controlSpotifyPlayback,
  createSpotifyAuthorizationUrl,
  disconnectSpotify,
  getSpotifyStatus,
  readSpotifyPlayback,
} from './spotify.js'
import { authenticateRequest } from './httpAuth.js'

const clientId = defineSecret('SPOTIFY_CLIENT_ID')
const clientSecret = defineSecret('SPOTIFY_CLIENT_SECRET')
const webAppUrl = defineString('RUBEN_WEB_APP_URL')
const region = 'us-central1'

function getRedirectUri() {
  const projectId = process.env.GCLOUD_PROJECT || process.env.GCP_PROJECT
  if (!projectId) throw new Error('Firebase project ID is unavailable.')
  if (process.env.FUNCTIONS_EMULATOR === 'true') {
    return `http://127.0.0.1:5001/${projectId}/${region}/spotifyOAuthCallback`
  }
  return `https://${region}-${projectId}.cloudfunctions.net/spotifyOAuthCallback`
}

function getReturnUrl(status) {
  const url = new URL('/integrations', webAppUrl.value())
  url.searchParams.set('spotify', status)
  return url.toString()
}

export const spotify = onRequest(
  { cors: true, region, secrets: [clientId, clientSecret] },
  async (request, response) => {
    if (request.method !== 'POST') {
      response.set('Allow', 'POST').status(405).json({ error: 'Use POST for Spotify actions.' })
      return
    }
    const user = await authenticateRequest(request, response, 'Spotify')
    if (!user) return

    const db = getFirestore()
    try {
      const { action } = request.body ?? {}
      if (action === 'connect') {
        const url = await createSpotifyAuthorizationUrl(db, user.uid, clientId.value(), getRedirectUri())
        response.json({ url })
      } else if (action === 'status') {
        response.json(await getSpotifyStatus(db, user.uid))
      } else if (action === 'playback') {
        response.json(await readSpotifyPlayback(db, user.uid, clientId.value(), clientSecret.value()))
      } else if (action === 'control') {
        response.json(await controlSpotifyPlayback(
          db,
          user.uid,
          request.body?.control,
          clientId.value(),
          clientSecret.value(),
        ))
      } else if (action === 'disconnect') {
        response.json(await disconnectSpotify(db, user.uid))
      } else {
        response.status(400).json({ error: 'Unknown Spotify action.' })
      }
    } catch (error) {
      console.error('Spotify operation failed.', error)
      response.status(500).json({ error: error.message || 'Spotify is unavailable.' })
    }
  },
)

export const spotifyOAuthCallback = onRequest(
  { region, secrets: [clientId, clientSecret] },
  async (request, response) => {
    if (request.method !== 'GET') {
      response.set('Allow', 'GET').status(405).send('Use GET for the Spotify OAuth callback.')
      return
    }

    try {
      const { code, state, error } = request.query
      if (typeof state === 'string' && /^[A-Za-z0-9_-]{43}$/.test(state) && error) {
        await getFirestore().collection('spotifyOAuthStates').doc(state).delete()
      }
      if (error || typeof code !== 'string' || typeof state !== 'string') {
        throw new Error('Spotify access was not granted.')
      }
      await completeSpotifyAuthorization(getFirestore(), {
        code,
        state,
        clientId: clientId.value(),
        clientSecret: clientSecret.value(),
        redirectUri: getRedirectUri(),
      })
      response.redirect(303, getReturnUrl('connected'))
    } catch (callbackError) {
      console.error('Spotify OAuth callback failed.', callbackError)
      response.redirect(303, getReturnUrl('error'))
    }
  },
)
