import { getFirebaseAuth } from './firebase'

function functionUrl(projectId) {
  const configuredUrl = import.meta.env.VITE_SPOTIFY_FUNCTION_URL?.trim()
  return configuredUrl || `https://us-central1-${projectId}.cloudfunctions.net/spotify`
}

async function callSpotify(action, options = {}) {
  const auth = await getFirebaseAuth()
  const user = auth.currentUser
  if (!user) throw new Error('Sign in before using Spotify.')
  const response = await fetch(functionUrl(auth.app.options.projectId), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await user.getIdToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ action, ...options }),
  })
  const text = await response.text()
  let payload
  try {
    payload = text ? JSON.parse(text) : {}
  } catch {
    throw new Error('Spotify returned an unreadable response.')
  }
  if (!response.ok) throw new Error(payload.error || 'Spotify is unavailable.')
  return payload
}

export async function connectSpotify() {
  const { url } = await callSpotify('connect')
  if (!url) throw new Error('Spotify did not provide an authorization link.')
  window.location.assign(url)
}

export function getSpotifyStatus() {
  return callSpotify('status')
}

export function disconnectSpotify() {
  return callSpotify('disconnect')
}

export function controlSpotifyPlayback(control) {
  return callSpotify('control', { control })
}
