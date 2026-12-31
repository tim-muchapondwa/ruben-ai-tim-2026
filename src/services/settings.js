import { defaultRoutineSettings } from '@/lib/routineSettings'
import { getFirestoreDb } from './firebase'

function assertUserId(userId) {
  if (typeof userId !== 'string' || !userId.trim()) throw new TypeError('A signed-in user is required.')
}

export async function getRoutineSettings(userId) {
  assertUserId(userId)
  const [{ doc, getDoc, serverTimestamp, setDoc }, db] = await Promise.all([
    import('firebase/firestore'),
    getFirestoreDb(),
  ])
  const reference = doc(db, 'users', userId)
  const snapshot = await getDoc(reference)
  if (!snapshot.exists()) throw new Error('Your account settings could not be found.')

  const saved = snapshot.data().routineSettings
  const settings = { ...defaultRoutineSettings, ...saved }
  if (Object.keys(defaultRoutineSettings).some((key) => saved?.[key] === undefined)) {
    await setDoc(reference, { routineSettings: settings, updatedAt: serverTimestamp() }, { merge: true })
  }
  return settings
}

export async function saveRoutineSettings(userId, settings) {
  assertUserId(userId)
  if (
    typeof settings.morningBriefing !== 'boolean' ||
    typeof settings.eveningReview !== 'boolean' ||
    typeof settings.notifications !== 'boolean' ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(settings.morningTime) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(settings.eveningTime)
  ) {
    throw new TypeError('Choose valid routine times and notification settings.')
  }
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: settings.timeZone }).format()
  } catch {
    throw new TypeError('Enter a valid IANA timezone, such as Africa/Johannesburg.')
  }

  const [{ doc, serverTimestamp, updateDoc }, db] = await Promise.all([
    import('firebase/firestore'),
    getFirestoreDb(),
  ])
  return updateDoc(doc(db, 'users', userId), {
    'routineSettings.morningBriefing': settings.morningBriefing,
    'routineSettings.eveningReview': settings.eveningReview,
    'routineSettings.notifications': settings.notifications,
    'routineSettings.morningTime': settings.morningTime,
    'routineSettings.eveningTime': settings.eveningTime,
    'routineSettings.timeZone': settings.timeZone,
    updatedAt: serverTimestamp(),
  })
}
