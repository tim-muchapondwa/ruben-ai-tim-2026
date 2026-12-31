function storageKey(userId, collection) {
  if (!userId || !['tasks', 'examTimetable'].includes(collection)) {
    throw new TypeError('Offline cache requires a user and a supported collection.')
  }
  return `ruben:offline:${userId}:${collection}`
}

export function readOfflineCollection(userId, collection) {
  if (typeof window === 'undefined') return undefined
  const key = storageKey(userId, collection)

  try {
    const stored = window.localStorage.getItem(key)
    if (stored === null) return undefined
    const records = JSON.parse(stored)
    if (!Array.isArray(records)) throw new TypeError('Cached records are not a list.')
    return records
  } catch (error) {
    console.warn(`Could not read the offline ${collection} cache.`, error)
    return undefined
  }
}

export function writeOfflineCollection(userId, collection, records) {
  if (typeof window === 'undefined') return
  if (!Array.isArray(records)) throw new TypeError('Offline cache records must be a list.')
  const key = storageKey(userId, collection)

  try {
    window.localStorage.setItem(key, JSON.stringify(records))
  } catch (error) {
    console.warn(`Could not save the offline ${collection} cache.`, error)
  }
}
