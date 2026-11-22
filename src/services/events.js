import { getFirestoreDb } from './firebase'

function mapEvent(document) {
  const data = document.data()
  const event = {
    ...data,
    id: document.id,
    sourceId: data.sourceId ?? document.id,
    date: data.date ?? data.day,
    time: data.time ?? data.startTime,
    type: data.type ?? 'event',
  }

  if (event.deleted === true) return event
  if (
    typeof event.title !== 'string' ||
    typeof event.date !== 'string' ||
    typeof event.time !== 'string' ||
    !Number.isFinite(event.duration) ||
    event.duration <= 0
  ) {
    throw new Error(`Event ${document.id} has invalid fields. Expected title, date, time, and positive duration.`)
  }
  return event
}

export function subscribeToEvents(userId, onData, onError) {
  let active = true
  let unsubscribe = () => {}

  Promise.all([import('firebase/firestore'), getFirestoreDb()])
    .then(([firestore, db]) => {
      if (!active) return
      const userQuery = firestore.query(
        firestore.collection(db, 'events'),
        firestore.where('userId', '==', userId),
      )
      unsubscribe = firestore.onSnapshot(
        userQuery,
        (snapshot) => {
          try {
            onData(snapshot.docs.map(mapEvent))
          } catch (error) {
            onError(error)
          }
        },
        onError,
      )
    })
    .catch((error) => {
      if (active) onError(error)
    })

  return () => {
    active = false
    unsubscribe()
  }
}

function eventDocumentId(userId, sourceId) {
  return `${encodeURIComponent(userId)}__${encodeURIComponent(sourceId)}`
}

export async function saveEvent(userId, event) {
  const sourceId = event.sourceId ?? event.id
  if (typeof sourceId !== 'string' || !sourceId.trim()) {
    throw new TypeError('An event ID is required to save a calendar event.')
  }
  if (
    typeof event.title !== 'string' ||
    typeof event.date !== 'string' ||
    typeof event.time !== 'string' ||
    !Number.isFinite(event.duration) ||
    event.duration <= 0
  ) {
    throw new TypeError('Calendar events require a title, date, time, and positive duration.')
  }

  const [{ doc, serverTimestamp, setDoc }, db] = await Promise.all([
    import('firebase/firestore'),
    getFirestoreDb(),
  ])
  return setDoc(doc(db, 'events', eventDocumentId(userId, sourceId)), {
    userId,
    sourceId,
    type: event.type ?? 'event',
    title: event.title,
    detail: event.detail ?? '',
    date: event.date,
    time: event.time,
    duration: event.duration,
    updatedAt: serverTimestamp(),
    deleted: false,
  }, { merge: true })
}

export async function deleteEvent(userId, event) {
  const sourceId = event.sourceId ?? event.id
  if (typeof sourceId !== 'string' || !sourceId.trim()) {
    throw new TypeError('An event ID is required to delete a calendar event.')
  }
  const [{ doc, serverTimestamp, setDoc }, db] = await Promise.all([
    import('firebase/firestore'),
    getFirestoreDb(),
  ])
  return setDoc(doc(db, 'events', eventDocumentId(userId, sourceId)), {
    userId,
    sourceId,
    deleted: true,
    updatedAt: serverTimestamp(),
  }, { merge: true })
}
