import { Buffer } from 'node:buffer'
import { randomBytes } from 'node:crypto'
import { FieldValue } from 'firebase-admin/firestore'

const stateLifetimeMs = 10 * 60 * 1000
const scopes = ['user-read-playback-state', 'user-read-currently-playing', 'user-modify-playback-state']

function integrationReference(db, userId) {
  return db.collection('integrations').doc(userId)
}

async function readJson(response, service) {
  const text = await response.text()
  let body
  try {
    body = text ? JSON.parse(text) : {}
  } catch {
    throw new Error(`${service} returned an invalid response.`)
  }
  if (!response.ok) {
    const message = body.error?.message || body.error_description || body.error || response.statusText
    throw new Error(`${service} request failed (${response.status}): ${message}.`)
  }
  return body
}

export async function getSpotifyStatus(db, userId) {
  const snapshot = await integrationReference(db, userId).get()
  return { connected: Boolean(snapshot.get('spotify.refreshToken')) }
}

export async function createSpotifyAuthorizationUrl(db, userId, clientId, redirectUri) {
  const state = randomBytes(32).toString('base64url')
  await db.collection('spotifyOAuthStates').doc(state).set({
    userId,
    createdAt: FieldValue.serverTimestamp(),
    expiresAt: Date.now() + stateLifetimeMs,
  })

  const query = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    scope: scopes.join(' '),
    state,
    show_dialog: 'true',
  })
  return `https://accounts.spotify.com/authorize?${query}`
}

export async function completeSpotifyAuthorization(db, {
  code,
  state,
  clientId,
  clientSecret,
  redirectUri,
}) {
  if (typeof state !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(state)) {
    throw new Error('Spotify authorization state is invalid.')
  }

  const stateReference = db.collection('spotifyOAuthStates').doc(state)
  const userId = await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(stateReference)
    if (!snapshot.exists) return null
    if (snapshot.get('expiresAt') < Date.now()) {
      transaction.delete(stateReference)
      return null
    }
    transaction.delete(stateReference)
    return snapshot.get('userId')
  })
  if (!userId) throw new Error('Spotify authorization expired. Please reconnect.')

  const tokens = await readJson(await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ code, redirect_uri: redirectUri, grant_type: 'authorization_code' }),
    signal: AbortSignal.timeout(10_000),
  }), 'Spotify OAuth')

  const reference = integrationReference(db, userId)
  const existing = await reference.get()
  const refreshToken = tokens.refresh_token ?? existing.get('spotify.refreshToken')
  if (!refreshToken) throw new Error('Spotify did not return a refresh token. Please reconnect.')
  await reference.set({
    userId,
    spotify: {
      refreshToken,
      scope: tokens.scope ?? scopes.join(' '),
      connectedAt: FieldValue.serverTimestamp(),
    },
  }, { merge: true })
  return userId
}

async function getAccessToken(db, userId, clientId, clientSecret) {
  const reference = integrationReference(db, userId)
  const snapshot = await reference.get()
  const refreshToken = snapshot.get('spotify.refreshToken')
  if (!refreshToken) throw new Error('Connect Spotify in Integrations first.')

  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ refresh_token: refreshToken, grant_type: 'refresh_token' }),
    signal: AbortSignal.timeout(10_000),
  })
  if (response.status === 400 || response.status === 401) {
    const text = await response.text()
    let body
    try {
      body = JSON.parse(text)
    } catch {
      throw new Error('Spotify token refresh returned an invalid response.')
    }
    if (body.error === 'invalid_grant') {
      await reference.update({ spotify: FieldValue.delete() })
      throw new Error('Spotify access expired. Reconnect in Integrations.')
    }
    throw new Error(`Spotify token refresh failed: ${body.error_description || body.error}.`)
  }
  const tokens = await readJson(response, 'Spotify token refresh')
  if (!tokens.access_token) throw new Error('Spotify returned no access token.')
  return tokens.access_token
}

async function spotifyRequest(accessToken, path, method = 'GET') {
  const response = await fetch(`https://api.spotify.com/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(10_000),
  })
  if (response.status === 204) return null
  if (response.status === 403) {
    throw new Error('Spotify playback controls require an active Premium account and device.')
  }
  return readJson(response, 'Spotify')
}

function mapPlayback(playback) {
  const item = playback?.item
  return {
    connected: true,
    playing: Boolean(playback?.is_playing),
    track: item ? {
      id: item.id,
      title: item.name,
      artist: (item.artists ?? []).map((artist) => artist.name).join(', '),
      album: item.album?.name ?? '',
      artwork: item.album?.images?.[0]?.url ?? '',
      url: item.external_urls?.spotify ?? '',
      elapsed: Math.floor((playback.progress_ms ?? 0) / 1000),
      duration: Math.floor((item.duration_ms ?? 0) / 1000),
    } : null,
  }
}

export async function readSpotifyPlayback(db, userId, clientId, clientSecret) {
  if (!(await getSpotifyStatus(db, userId)).connected) {
    return { connected: false, track: null, playing: false }
  }
  const accessToken = await getAccessToken(db, userId, clientId, clientSecret)
  return mapPlayback(await spotifyRequest(accessToken, '/me/player'))
}

export async function controlSpotifyPlayback(db, userId, action, clientId, clientSecret) {
  const paths = {
    play: ['/me/player/play', 'PUT'],
    pause: ['/me/player/pause', 'PUT'],
    next: ['/me/player/next', 'POST'],
    previous: ['/me/player/previous', 'POST'],
  }
  if (!Object.hasOwn(paths, action)) throw new Error('Choose a valid Spotify playback action.')
  const accessToken = await getAccessToken(db, userId, clientId, clientSecret)
  await spotifyRequest(accessToken, paths[action][0], paths[action][1])
  return { action, ...mapPlayback(await spotifyRequest(accessToken, '/me/player')) }
}

export async function disconnectSpotify(db, userId) {
  const reference = integrationReference(db, userId)
  const snapshot = await reference.get()
  if (!snapshot.get('spotify.refreshToken')) return { connected: false }
  await reference.update({ spotify: FieldValue.delete() })
  return { connected: false }
}
