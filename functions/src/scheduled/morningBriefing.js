import { getFirestore } from 'firebase-admin/firestore'
import { defineSecret } from 'firebase-functions/params'
import { onSchedule } from 'firebase-functions/v2/scheduler'
import { runScheduledBriefing } from './briefingRunner.js'

const geminiApiKey = defineSecret('GEMINI_API_KEY')
const googleClientId = defineSecret('GOOGLE_CLIENT_ID')
const googleClientSecret = defineSecret('GOOGLE_CLIENT_SECRET')

export const morningBriefing = onSchedule(
  {
    schedule: 'every 1 minutes',
    timeZone: 'Africa/Johannesburg',
    region: 'us-central1',
    timeoutSeconds: 540,
    secrets: [geminiApiKey, googleClientId, googleClientSecret],
  },
  () => runScheduledBriefing({
    db: getFirestore(),
    kind: 'morning',
    apiKey: geminiApiKey.value(),
    clientId: googleClientId.value(),
    clientSecret: googleClientSecret.value(),
  }),
)
