import { getFirebaseFunctions, getFirestoreDb } from './firebase'

export function subscribeToBriefing(userId, onBriefing, onError) {
  let active = true
  const unsubscribers = []
  Promise.all([import('firebase/firestore'), getFirestoreDb()])
    .then(([firestore, db]) => {
      if (!active) return
      const byKind = new Map()
      const kinds = ['morning', 'evening']
      kinds.forEach((kind) => {
        const briefingQuery = firestore.query(
          firestore.collection(db, 'briefings'),
          firestore.where('userId', '==', userId),
          firestore.where('kind', '==', kind),
          firestore.orderBy('date', 'desc'),
          firestore.limit(10),
        )
        const unsubscribe = firestore.onSnapshot(briefingQuery, (snapshot) => {
          byKind.set(kind, snapshot.docs
            .map((document) => ({ ...document.data(), id: document.id }))
            .find((item) => item.status === 'ready') ?? null)
          const briefing = [...byKind.values()]
            .filter(Boolean)
            .sort((left, right) => (
              right.date.localeCompare(left.date) ||
              (right.createdAt?.toMillis?.() ?? 0) - (left.createdAt?.toMillis?.() ?? 0)
            ))[0] ?? null
          onBriefing(briefing)
        }, onError)
        unsubscribers.push(unsubscribe)
      })
    })
    .catch((error) => {
      if (active) onError(error)
    })
  return () => {
    active = false
    unsubscribers.forEach((unsubscribe) => unsubscribe())
  }
}

export async function requestBriefing(kind) {
  if (!['morning', 'evening'].includes(kind)) {
    throw new TypeError('Choose a morning or evening briefing.')
  }
  const [functionsSdk, functions] = await Promise.all([
    import('firebase/functions'),
    getFirebaseFunctions(),
  ])
  const generate = functionsSdk.httpsCallable(functions, 'generateBriefingOnDemand')
  const result = await generate({ kind })
  return result.data
}
