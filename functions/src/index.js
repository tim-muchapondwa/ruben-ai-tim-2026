import { getAuth } from 'firebase-admin/auth'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { defineSecret } from 'firebase-functions/params'
import { HttpsError, onCall, onRequest } from 'firebase-functions/v2/https'
export { googleCalendar, googleCalendarOAuthCallback } from './integrations/googleHttp.js'
export { liveData } from './integrations/liveDataHttp.js'
export { spotify, spotifyOAuthCallback } from './integrations/spotifyHttp.js'
export { notificationTokens } from './notifications/http.js'
import { runBrain } from './ruben/brain.js'
import { runOnDemandBriefing } from './scheduled/briefingRunner.js'
export { eveningReview } from './scheduled/eveningReview.js'
export { morningBriefing } from './scheduled/morningBriefing.js'

initializeApp()

const geminiApiKey = defineSecret('GEMINI_API_KEY')
const googleClientId = defineSecret('GOOGLE_CLIENT_ID')
const googleClientSecret = defineSecret('GOOGLE_CLIENT_SECRET')
const footballDataApiKey = defineSecret('FOOTBALL_DATA_API_KEY')
const youtubeApiKey = defineSecret('YOUTUBE_API_KEY')
const spotifyClientId = defineSecret('SPOTIFY_CLIENT_ID')
const spotifyClientSecret = defineSecret('SPOTIFY_CLIENT_SECRET')
const db = getFirestore()

export const generateBriefingOnDemand = onCall(
  {
    region: 'us-central1',
    timeoutSeconds: 120,
    secrets: [geminiApiKey, googleClientId, googleClientSecret],
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Sign in before generating a briefing.')
    }
    const { kind } = request.data ?? {}
    if (!['morning', 'evening'].includes(kind)) {
      throw new HttpsError('invalid-argument', 'Choose a morning or evening briefing.')
    }

    try {
      return await runOnDemandBriefing({
        db,
        userId: request.auth.uid,
        kind,
        apiKey: geminiApiKey.value(),
        clientId: googleClientId.value(),
        clientSecret: googleClientSecret.value(),
      })
    } catch (error) {
      console.error('On-demand briefing generation failed.', error)
      throw new HttpsError(
        'internal',
        'The briefing could not be generated. Check the local Functions logs.',
      )
    }
  },
)

export const ruben = onRequest(
  {
    cors: true,
    region: 'us-central1',
    timeoutSeconds: 120,
    secrets: [
      geminiApiKey,
      googleClientId,
      googleClientSecret,
      footballDataApiKey,
      youtubeApiKey,
      spotifyClientId,
      spotifyClientSecret,
    ],
  },
  async (request, response) => {
    if (request.method !== 'POST') {
      response.set('Allow', 'POST').status(405).json({ error: 'Use POST to send a message.' })
      return
    }

    const authorization = request.get('authorization') ?? ''
    const token = authorization.match(/^Bearer (.+)$/i)?.[1]
    if (!token) {
      response.status(401).json({ error: 'Sign in before messaging Ruben.' })
      return
    }

    let user
    try {
      user = await getAuth().verifyIdToken(token)
    } catch (error) {
      console.warn('Ruben rejected an invalid Firebase ID token.', error)
      response.status(401).json({ error: 'Your sign-in has expired. Please sign in again.' })
      return
    }

    const prompt = typeof request.body?.prompt === 'string' ? request.body.prompt.trim() : ''
    const conversationId = request.body?.conversationId
    const timeZone = request.body?.timeZone ?? 'Africa/Johannesburg'
    if (!prompt || prompt.length > 4000) {
      response.status(400).json({ error: 'Messages must contain between 1 and 4000 characters.' })
      return
    }
    if (
      typeof conversationId !== 'string' ||
      !/^[A-Za-z0-9_-]{1,128}$/.test(conversationId)
    ) {
      response.status(400).json({ error: 'A valid conversation ID is required.' })
      return
    }
    if (typeof timeZone !== 'string' || timeZone.length > 100) {
      response.status(400).json({ error: 'A valid timezone is required.' })
      return
    }
    try {
      new Intl.DateTimeFormat('en-US', { timeZone }).format(new Date())
    } catch {
      response.status(400).json({ error: 'A valid timezone is required.' })
      return
    }

    response.set({
      'Cache-Control': 'no-cache, no-transform',
      'Content-Type': 'text/event-stream; charset=utf-8',
      'X-Accel-Buffering': 'no',
    })
    response.status(200)
    response.flushHeaders()

    const controller = new AbortController()
    response.on('close', () => {
      if (!response.writableEnded) controller.abort()
    })

    try {
      await runBrain({
        db,
        userId: user.uid,
        conversationId,
        prompt,
        timeZone,
        apiKey: geminiApiKey.value(),
        googleClientId: googleClientId.value(),
        googleClientSecret: googleClientSecret.value(),
        footballApiKey: footballDataApiKey.value(),
        youtubeApiKey: youtubeApiKey.value(),
        spotifyClientId: spotifyClientId.value(),
        spotifyClientSecret: spotifyClientSecret.value(),
        response,
        signal: controller.signal,
      })
      if (!response.writableEnded) response.end()
    } catch (error) {
      if (!controller.signal.aborted) {
        console.error('Ruben request failed.', error)
        if (!response.writableEnded && !response.destroyed) {
          response.write(`data: ${JSON.stringify({
            type: 'error',
            message: 'Ruben could not complete that reply. Please try again.',
          })}\n\n`)
          response.end()
        }
      }
    }
  },
)
