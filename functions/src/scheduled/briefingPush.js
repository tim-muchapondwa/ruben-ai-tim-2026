import { FieldValue } from 'firebase-admin/firestore'
import { getMessaging } from 'firebase-admin/messaging'

const leaseMilliseconds = 5 * 60 * 1000

export async function sendScheduledPush(db, userId, kind, notificationReference, notification) {
  const reserved = await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(notificationReference)
    const previous = snapshot.data()
    if (previous?.pushStatus === 'sent' || previous?.pushLeaseUntil > Date.now()) return false
    transaction.set(notificationReference, {
      pushStatus: 'sending',
      pushLeaseUntil: Date.now() + leaseMilliseconds,
    }, { merge: true })
    return true
  })
  if (!reserved) return

  const devices = await db.collection('notificationTokens').doc(userId)
    .collection('devices').get()
  const tokenDocuments = devices.docs.filter((document) => typeof document.get('token') === 'string')
  if (!tokenDocuments.length) {
    await notificationReference.set({ pushStatus: 'waiting-for-device', pushLeaseUntil: 0 }, { merge: true })
    return
  }

  const result = await getMessaging().sendEachForMulticast({
    tokens: tokenDocuments.map((document) => document.get('token')),
    data: {
      title: notification.title,
      body: notification.body,
      url: '/',
      kind,
      notificationId: notificationReference.id,
    },
    webpush: { headers: { Urgency: 'normal' } },
  })
  const failures = result.responses.filter((sendResult) => !sendResult.success)
  if (failures.length) {
    console.warn(`Firebase Cloud Messaging failed for ${failures.length} device(s).`, failures.map(
      (sendResult) => sendResult.error?.code || 'unknown-error',
    ))
  }
  const staleCodes = new Set([
    'messaging/registration-token-not-registered',
    'messaging/invalid-registration-token',
  ])
  await Promise.all(result.responses.map((sendResult, index) => {
    if (sendResult.success || !staleCodes.has(sendResult.error?.code)) return Promise.resolve()
    return tokenDocuments[index].ref.delete()
  }))
  await notificationReference.set({
    pushStatus: result.successCount ? 'sent' : 'failed',
    pushSentAt: result.successCount ? FieldValue.serverTimestamp() : null,
    pushLeaseUntil: 0,
  }, { merge: true })
}
