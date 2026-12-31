import { getFirebaseAuth } from './firebase'

function calendarFunctionUrl(projectId) {
  const configuredUrl = import.meta.env.VITE_GOOGLE_CALENDAR_FUNCTION_URL?.trim()
  return configuredUrl || `https://us-central1-${projectId}.cloudfunctions.net/googleCalendar`
}

async function callCalendarFunction(action, options = {}) {
  const auth = await getFirebaseAuth()
  const user = auth.currentUser
  if (!user) throw new Error('Sign in before using Google Calendar.')

  const response = await fetch(calendarFunctionUrl(auth.app.options.projectId), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await user.getIdToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ action, ...options }),
  })
  const payload = await response.json()
  if (!response.ok) throw new Error(payload.error || 'Google Calendar is unavailable.')
  return payload
}

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function timeKey(date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function mapCalendarEvent(event) {
  const start = event.allDay ? null : new Date(event.start)
  const end = event.allDay ? null : new Date(event.end)
  if (
    start &&
    (!Number.isFinite(start.getTime()) ||
      !Number.isFinite(end.getTime()) ||
      end <= start)
  ) {
    throw new Error(`Google Calendar event ${event.id} has an invalid time.`)
  }
  const duration = event.allDay
    ? 60
    : Math.max(15, Math.round((end.getTime() - start.getTime()) / 60_000))

  return {
    id: event.id,
    sourceId: `google:${event.id}`,
    provider: 'google',
    type: 'event',
    title: event.title,
    detail: event.detail || '',
    date: event.allDay ? event.start : dateKey(start),
    time: event.allDay ? '09:00' : timeKey(start),
    duration,
    allDay: event.allDay,
    htmlLink: event.htmlLink,
  }
}

export async function connectGoogleCalendar() {
  const { url } = await callCalendarFunction('connect')
  if (!url) throw new Error('Google did not provide an authorization link.')
  window.location.assign(url)
}

export function getGoogleCalendarStatus() {
  return callCalendarFunction('status')
}

export async function getCalendarEvents() {
  const result = await callCalendarFunction('events')
  return {
    connected: Boolean(result.connected),
    events: result.events.map(mapCalendarEvent),
  }
}

export function disconnectGoogleCalendar() {
  return callCalendarFunction('disconnect')
}

export function resolveCalendarConfirmation(conversationId, confirmationId, decision) {
  return callCalendarFunction('resolve-confirmation', {
    conversationId,
    confirmationId,
    decision,
  })
}
