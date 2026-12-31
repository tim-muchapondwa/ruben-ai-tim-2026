import process from 'node:process'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { defineSecret, defineString } from 'firebase-functions/params'
import { onRequest } from 'firebase-functions/v2/https'
import {
  completeGoogleCalendarAuthorization,
  createGoogleCalendarAuthorizationUrl,
  createGoogleCalendarEvent,
  disconnectGoogleCalendar,
  getGoogleCalendarStatus,
  readGoogleCalendarEvents,
} from './google.js'

const clientId = defineSecret('GOOGLE_CLIENT_ID')
const clientSecret = defineSecret('GOOGLE_CLIENT_SECRET')
const webAppUrl = defineString('RUBEN_WEB_APP_URL')
const region = 'us-central1'

function getRedirectUri() {
  const projectId = process.env.GCLOUD_PROJECT || process.env.GCP_PROJECT
  if (!projectId) throw new Error('Firebase project ID is unavailable.')
  if (process.env.FUNCTIONS_EMULATOR === 'true') {
    return `http://localhost:5001/${projectId}/${region}/googleCalendarOAuthCallback`
  }
  return `https://${region}-${projectId}.cloudfunctions.net/googleCalendarOAuthCallback`
}

function getReturnUrl(status) {
  const url = new URL('/integrations', webAppUrl.value())
  url.searchParams.set('calendar', status)
  return url.toString()
}

async function authenticate(request, response) {
  const token = request.get('authorization')?.match(/^Bearer (.+)$/i)?.[1]
  if (!token) {
    response.status(401).json({ error: 'Sign in before using Google Calendar.' })
    return null
  }
  try {
    return await getAuth().verifyIdToken(token)
  } catch (error) {
    console.warn('Google Calendar rejected an invalid Firebase ID token.', error)
    response.status(401).json({ error: 'Your sign-in has expired. Please sign in again.' })
    return null
  }
}

async function resolveConfirmation(db, userId, requestBody) {
  const { conversationId, confirmationId, decision } = requestBody
  if (
    typeof conversationId !== 'string' ||
    !/^[A-Za-z0-9_-]{1,128}$/.test(conversationId) ||
    typeof confirmationId !== 'string' ||
    !/^[0-9a-f-]{36}$/i.test(confirmationId) ||
    !['confirm', 'cancel'].includes(decision)
  ) {
    throw new Error('The calendar confirmation request is invalid.')
  }

  const conversation = db.collection('conversations').doc(conversationId)
  const conversationSnapshot = await conversation.get()
  if (!conversationSnapshot.exists || conversationSnapshot.get('userId') !== userId) {
    throw new Error('The conversation could not be found.')
  }
  const action = conversation.collection('pendingCalendarEvents').doc(confirmationId)
  let outcome = ''
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(action)
    if (!snapshot.exists || snapshot.get('userId') !== userId) {
      throw new Error('The calendar confirmation could not be found.')
    }
    const currentStatus = snapshot.get('status')
    if (currentStatus !== 'pending') {
      outcome = currentStatus
      return
    }
    if (snapshot.get('expiresAt') < Date.now()) {
      transaction.update(action, { status: 'expired' })
      outcome = 'expired'
      return
    }
    if (decision === 'cancel') {
      transaction.update(action, { status: 'cancelled' })
      outcome = 'cancelled'
      return
    }
    transaction.update(action, { status: 'processing' })
    outcome = 'processing'
  })

  if (outcome !== 'processing') return { status: outcome }
  const pending = await action.get()
  try {
    const event = await createGoogleCalendarEvent(
      db,
      userId,
      pending.get('event'),
      clientId.value(),
      clientSecret.value(),
    )
    await action.update({ status: 'confirmed', googleEventId: event.id })
    return { status: 'confirmed', event }
  } catch (error) {
    await action.update({ status: 'failed' })
    throw error
  }
}

export const googleCalendar = onRequest(
  { cors: true, region, secrets: [clientId, clientSecret] },
  async (request, response) => {
    if (request.method !== 'POST') {
      response.set('Allow', 'POST').status(405).json({ error: 'Use POST for Google Calendar actions.' })
      return
    }
    const user = await authenticate(request, response)
    if (!user) return

    const db = getFirestore()
    try {
      const { action } = request.body ?? {}
      if (action === 'connect') {
        const url = await createGoogleCalendarAuthorizationUrl(
          db,
          user.uid,
          clientId.value(),
          getRedirectUri(),
        )
        response.json({ url })
      } else if (action === 'status') {
        response.json(await getGoogleCalendarStatus(db, user.uid))
      } else if (action === 'events') {
        response.json(await readGoogleCalendarEvents(
          db,
          user.uid,
          clientId.value(),
          clientSecret.value(),
          { includeOngoing: true },
        ))
      } else if (action === 'disconnect') {
        response.json(await disconnectGoogleCalendar(db, user.uid))
      } else if (action === 'resolve-confirmation') {
        response.json(await resolveConfirmation(db, user.uid, request.body))
      } else {
        response.status(400).json({ error: 'Unknown Google Calendar action.' })
      }
    } catch (error) {
      console.error('Google Calendar operation failed.', error)
      response.status(500).json({ error: error.message || 'Google Calendar is unavailable.' })
    }
  },
)

export const googleCalendarOAuthCallback = onRequest(
  { region, secrets: [clientId, clientSecret] },
  async (request, response) => {
    if (request.method !== 'GET') {
      response.set('Allow', 'GET').status(405).send('Use GET for the Google Calendar OAuth callback.')
      return
    }

    const db = getFirestore()
    const { code, state, error } = request.query
    try {
      if (typeof state === 'string' && /^[A-Za-z0-9_-]{43}$/.test(state) && error) {
        await db.collection('googleCalendarOAuthStates').doc(state).delete()
      }
      if (error || typeof code !== 'string' || typeof state !== 'string') {
        throw new Error('Google Calendar access was not granted.')
      }
      await completeGoogleCalendarAuthorization(db, {
        code,
        state,
        clientId: clientId.value(),
        clientSecret: clientSecret.value(),
        redirectUri: getRedirectUri(),
      })
      response.redirect(303, getReturnUrl('connected'))
    } catch (callbackError) {
      console.error('Google Calendar OAuth callback failed.', callbackError)
      response.redirect(303, getReturnUrl('error'))
    }
  },
)
