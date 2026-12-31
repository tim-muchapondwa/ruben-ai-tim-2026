import { createHash } from 'node:crypto'
import { FieldValue } from 'firebase-admin/firestore'

export const providerCacheTtlMs = 5 * 60 * 1000

export async function withFeedCache(db, userId, provider, cacheKey, load, ttlMs = providerCacheTtlMs) {
  const keyHash = createHash('sha256')
    .update(`${userId}\0${provider}\0${cacheKey}`)
    .digest('hex')
  const reference = db.collection('feedItems').doc(`cache_${keyHash}`)
  const snapshot = await reference.get()
  const expiresAt = snapshot.get('expiresAt')
  if (snapshot.exists && Number.isFinite(expiresAt) && expiresAt > Date.now()) {
    return snapshot.get('value')
  }

  const value = await load()
  await reference.set({
    userId: '_provider-cache',
    kind: 'provider-cache',
    provider,
    cacheKeyHash: keyHash,
    value,
    cachedAt: FieldValue.serverTimestamp(),
    expiresAt: Date.now() + ttlMs,
  })
  return value
}
