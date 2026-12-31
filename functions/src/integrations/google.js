import { randomBytes } from 'node:crypto'
import { FieldValue } from 'firebase-admin/firestore'

const calendarScope = 'https://www.googleapis.com/auth/calendar.events'
const oauthStateLifetime = 10 * 60 * 1000
const oauthStatePattern = /^[A-Za-z0-9_-]{43}$/

async function readJson(response, service) {
  const body = await response.text()
  let data
  try {
    data = body ? JSON.parse(body) : {}
  } catch {
    throw new Error(`${service} returned an invalid response.`)
  }
  if (!response.ok) {
    const message = data.error_description ?? data.error?.message ?? data.error
    throw new Error(`${service} request failed: ${message || response.statusText}.`)
  }
  return data
}

function integrationReference(db, userId) {
  return db.collection('integrations').doc(userId)
}

export async function getGoogleCalendarStatus(db, userId) {
  const snapshot = await integrationReference(db, userId).get()
  return { connected: Boolean(snapshot.get('googleCalendar.refreshToken')) }
}

export async function createGoogleCalendarAuthorizationUrl(db, userId, clientId, redirectUri) {
  const state = randomBytes(32).toString('base64url')
  await db.collection('googleCalendarOAuthStates').doc(state).set({
    userId,
    createdAt: FieldValue.serverTimestamp(),
    expiresAt: Date.now() + oauthStateLifetime,
  })

  const query = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: calendarScope,
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
  })
  return `https://accounts.google.com/o/oauth2/v2/auth?${query}`
}

export async function completeGoogleCalendarAuthorization(db, {
  code,
  state,
  clientId,
  clientSecret,
  redirectUri,
}) {
  if (typeof state !== 'string' || !oauthStatePattern.test(state)) {
    throw new Error('Google Calendar authorization state is invalid.')
  }

  const stateReference = db.collection('googleCalendarOAuthStates').doc(state)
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
  if (!userId) throw new Error('Google Calendar authorization expired. Please reconnect.')

  const tokens = await readJson(await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  }), 'Google OAuth')

  const reference = integrationReference(db, userId)
  const existing = await reference.get()
  const refreshToken = tokens.refresh_token ?? existing.get('googleCalendar.refreshToken')
  if (!refreshToken) throw new Error('Google did not return a refresh token. Please reconnect and grant access.')

  await reference.set({
    userId,
    googleCalendar: {
      refreshToken,
      scope: tokens.scope ?? calendarScope,
      connectedAt: FieldValue.serverTimestamp(),
    },
  }, { merge: true })
  return userId
}

async function getAccessToken(db, userId, clientId, clientSecret) {
  const snapshot = await integrationReference(db, userId).get()
  const refreshToken = snapshot.get('googleCalendar.refreshToken')
  if (!refreshToken) throw new Error('Connect Google Calendar in Integrations first.')

  const tokens = await readJson(await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  }), 'Google token refresh')
  if (!tokens.access_token) throw new Error('Google returned no access token.')
  return tokens.access_token
}

export async function readGoogleCalendarEvents(
  db,
  userId,
  clientId,
  clientSecret,
  { includeOngoing = false } = {},
) {
  if (!(await getGoogleCalendarStatus(db, userId)).connected) {
    return { connected: false, events: [] }
  }

  const accessToken = await getAccessToken(db, userId, clientId, clientSecret)
  const now = Date.now()
  const timeMin = new Date(now - (includeOngoing ? 24 * 60 * 60 * 1000 : 0)).toISOString()
  const timeMax = new Date(now + (includeOngoing ? 90 : 30) * 24 * 60 * 60 * 1000).toISOString()
  const query = new URLSearchParams({
    timeMin,
    timeMax,
    maxResults: includeOngoing ? '100' : '25',
    orderBy: 'startTime',
    singleEvents: 'true',
  })
  const result = await readJson(await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${query}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  ), 'Google Calendar')

  return {
    connected: true,
    events: (result.items ?? [])
      .filter((event) => event.status !== 'cancelled' && event.start && event.end)
      .map((event) => ({
        id: event.id,
        title: event.summary || '(Untitled event)',
        start: event.start.dateTime ?? event.start.date,
        end: event.end.dateTime ?? event.end.date,
        allDay: Boolean(event.start.date),
        timeZone: event.start.timeZone,
        detail: event.location || event.description || '',
        htmlLink: event.htmlLink,
      })),
  }
}

export async function createGoogleCalendarEvent(db, userId, event, clientId, clientSecret) {
  const accessToken = await getAccessToken(db, userId, clientId, clientSecret)
  const body = {
    summary: event.title,
    description: event.description || undefined,
    location: event.location || undefined,
    start: { dateTime: event.start, ...(event.timeZone && { timeZone: event.timeZone }) },
    end: { dateTime: event.end, ...(event.timeZone && { timeZone: event.timeZone }) },
  }
  const created = await readJson(await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    },
  ), 'Google Calendar event creation')
  return {
    id: created.id,
    title: created.summary || event.title,
    start: created.start?.dateTime ?? event.start,
    end: created.end?.dateTime ?? event.end,
    detail: created.location || created.description || '',
    htmlLink: created.htmlLink,
  }
}

export async function disconnectGoogleCalendar(db, userId) {
  const reference = integrationReference(db, userId)
  const snapshot = await reference.get()
  const refreshToken = snapshot.get('googleCalendar.refreshToken')
  if (!refreshToken) return { connected: false }

  await reference.update({ googleCalendar: FieldValue.delete() })
  const response = await fetch('https://oauth2.googleapis.com/revoke', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ token: refreshToken }),
  })
  return {
    connected: false,
    warning: response.ok ? '' : 'Ruben disconnected locally, but Google did not confirm token revocation.',
  }
}
