import { FieldValue } from 'firebase-admin/firestore'
import { sendScheduledPush } from './briefingPush.js'
import { generateBriefing, loadBriefingContext } from './briefingContent.js'

const defaultRoutineSettings = {
  morningBriefing: true,
  eveningReview: true,
  notifications: false,
  morningTime: '08:00',
  eveningTime: '20:00',
  timeZone: 'Africa/Johannesburg',
}
const retryWindowMinutes = 10
const leaseMilliseconds = 5 * 60 * 1000

function localClock(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    minutes: Number(values.hour) * 60 + Number(values.minute),
  }
}

function isWithinRoutineWindow(nowMinutes, routineTime) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(routineTime)) return false
  const [hours, minutes] = routineTime.split(':').map(Number)
  const difference = nowMinutes - (hours * 60 + minutes)
  return difference >= 0 && difference < retryWindowMinutes
}

export function getDueRoutineDate(now, timeZone, routineTime) {
  const clock = localClock(now, timeZone)
  return isWithinRoutineWindow(clock.minutes, routineTime) ? clock.date : null
}

async function reserveBriefing(db, reference, userId, kind, date, timeZone) {
  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(reference)
    const previous = snapshot.data()
    if (previous?.status === 'ready') return 'ready'
    if (previous?.leaseUntil > Date.now()) return 'busy'
    transaction.set(reference, {
      userId,
      kind,
      date,
      timeZone,
      status: 'generating',
      leaseUntil: Date.now() + leaseMilliseconds,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true })
    return 'reserved'
  })
}

async function ensureNotification(db, reference, notification) {
  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(reference)
    if (snapshot.exists) return snapshot.data()
    transaction.create(reference, {
      ...notification,
      createdAt: FieldValue.serverTimestamp(),
      readAt: null,
    })
    return notification
  })
}

async function buildBriefingForUser({
  db,
  userId,
  kind,
  date,
  timeZone,
  apiKey,
  clientId,
  clientSecret,
}) {
  const briefingReference = db.collection('briefings').doc(`${userId}_${kind}_${date}`)
  const reservation = await reserveBriefing(
    db, briefingReference, userId, kind, date, timeZone,
  )
  if (reservation === 'busy') return null

  if (reservation === 'reserved') {
    try {
      const context = await loadBriefingContext(
        db, userId, date, timeZone, clientId, clientSecret,
      )
      const briefing = await generateBriefing(kind, context, apiKey)
      await briefingReference.set({
        userId,
        kind,
        date,
        timeZone,
        status: 'ready',
        ...briefing,
        createdAt: FieldValue.serverTimestamp(),
        leaseUntil: 0,
      }, { merge: true })
    } catch (error) {
      await briefingReference.set({
        status: 'failed',
        leaseUntil: 0,
        lastError: error.message,
        updatedAt: FieldValue.serverTimestamp(),
      }, { merge: true })
      throw error
    }
  }

  const briefing = (await briefingReference.get()).data()
  return briefing?.status === 'ready'
    ? { ...briefing, id: briefingReference.id }
    : null
}

async function processUser({ db, profile, kind, now, apiKey, clientId, clientSecret }) {
  const userId = profile.id
  const routineSettings = { ...defaultRoutineSettings, ...profile.data().routineSettings }
  const preference = kind === 'morning' ? 'morningBriefing' : 'eveningReview'
  const scheduledTime = kind === 'morning' ? routineSettings.morningTime : routineSettings.eveningTime
  let date
  try {
    date = getDueRoutineDate(now, routineSettings.timeZone, scheduledTime)
  } catch (error) {
    console.warn(`Skipping ${kind} briefing for ${userId}: invalid timezone.`, error)
    return
  }
  if (!routineSettings[preference] || !date) return

  const briefing = await buildBriefingForUser({
    db,
    userId,
    kind,
    date,
    timeZone: routineSettings.timeZone,
    apiKey,
    clientId,
    clientSecret,
  })
  if (!briefing) return

  const notificationReference = db.collection('notifications').doc(`${userId}_${kind}_${date}`)
  const notification = await ensureNotification(db, notificationReference, {
    userId,
    kind,
    briefingId: briefing.id,
    title: kind === 'morning' ? 'Your morning briefing is ready' : 'Your evening review is ready',
    body: briefing.summary,
  })
  if (routineSettings.notifications === true) {
    await sendScheduledPush(db, userId, kind, notificationReference, notification)
  }
}

export async function runOnDemandBriefing({
  db,
  userId,
  kind,
  now = new Date(),
  apiKey,
  clientId,
  clientSecret,
}) {
  if (!['morning', 'evening'].includes(kind)) throw new TypeError('Unknown briefing type.')

  const profile = await db.collection('users').doc(userId).get()
  if (!profile.exists) throw new Error('The signed-in user profile could not be found.')

  const routineSettings = { ...defaultRoutineSettings, ...profile.data().routineSettings }
  const { date } = localClock(now, routineSettings.timeZone)
  const briefing = await buildBriefingForUser({
    db,
    userId,
    kind,
    date,
    timeZone: routineSettings.timeZone,
    apiKey,
    clientId,
    clientSecret,
  })
  if (!briefing) throw new Error('This briefing is already being generated. Try again shortly.')

  return {
    id: briefing.id,
    kind: briefing.kind,
    date: briefing.date,
    summary: briefing.summary,
    highlights: briefing.highlights,
  }
}

export async function runScheduledBriefing({ db, kind, now = new Date(), apiKey, clientId, clientSecret }) {
  if (!['morning', 'evening'].includes(kind)) throw new TypeError('Unknown briefing schedule.')
  const preference = kind === 'morning' ? 'morningBriefing' : 'eveningReview'
  const users = await db.collection('users').where(`routineSettings.${preference}`, '==', true).get()
  for (const profile of users.docs) {
    try {
      await processUser({ db, profile, kind, now, apiKey, clientId, clientSecret })
    } catch (error) {
      console.error(`Could not create or deliver ${kind} briefing for ${profile.id}.`, error)
    }
  }
}
