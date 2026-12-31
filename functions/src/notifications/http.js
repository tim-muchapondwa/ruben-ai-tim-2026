import { createHash } from 'node:crypto'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { onRequest } from 'firebase-functions/v2/https'

async function authenticate(request, response) {
  const token = request.get('authorization')?.match(/^Bearer (.+)$/i)?.[1]
  if (!token) {
    response.status(401).json({ error: 'Sign in to manage browser notifications.' })
    return null
  }
  try {
    return await getAuth().verifyIdToken(token)
  } catch (error) {
    console.warn('Notification token endpoint rejected an invalid Firebase ID token.', error)
    response.status(401).json({ error: 'Your sign-in has expired. Please sign in again.' })
    return null
  }
}

export const notificationTokens = onRequest(
  { cors: true, region: 'us-central1' },
  async (request, response) => {
    if (request.method !== 'POST') {
      response.set('Allow', 'POST').status(405).json({ error: 'Use POST to manage notification tokens.' })
      return
    }

    const user = await authenticate(request, response)
    if (!user) return

    try {
      const { action, token } = request.body ?? {}
      const db = getFirestore()
      const devices = db.collection('notificationTokens').doc(user.uid).collection('devices')
      if (action === 'register') {
        if (typeof token !== 'string' || token.length < 20 || token.length > 4096) {
          response.status(400).json({ error: 'A valid browser notification token is required.' })
          return
        }
        const id = createHash('sha256').update(token).digest('hex')
        await devices.doc(id).set({
          userId: user.uid,
          token,
          updatedAt: FieldValue.serverTimestamp(),
        }, { merge: true })
        response.json({ registered: true })
        return
      }

      if (action === 'clear') {
        const snapshot = await devices.get()
        if (snapshot.empty) {
          response.json({ cleared: 0 })
          return
        }
        const batch = db.batch()
        snapshot.docs.forEach((document) => batch.delete(document.ref))
        await batch.commit()
        response.json({ cleared: snapshot.size })
        return
      }

      response.status(400).json({ error: 'Unknown notification token action.' })
    } catch (error) {
      console.error(`Could not ${request.body?.action || 'update'} browser notification tokens.`, error)
      response.status(500).json({ error: 'Browser notification tokens could not be updated.' })
    }
  },
)
