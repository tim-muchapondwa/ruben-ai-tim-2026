import { getFirebaseApp, getFirebaseAuth, getFirestoreDb } from './firebase'

function notificationFunctionUrl(projectId) {
  const configuredUrl = import.meta.env.VITE_NOTIFICATION_FUNCTION_URL?.trim()
  return configuredUrl || `https://us-central1-${projectId}.cloudfunctions.net/notificationTokens`
}

async function updateDeviceTokens(action, token) {
  const auth = await getFirebaseAuth()
  const user = auth.currentUser
  if (!user) throw new Error('Sign in before managing browser notifications.')
  const response = await fetch(notificationFunctionUrl(auth.app.options.projectId), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await user.getIdToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ action, ...(token && { token }) }),
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Browser notifications could not be updated.')
  return result
}

export async function enablePushNotifications() {
  if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) {
    throw new Error('This browser does not support push notifications. Ruben can still save briefings in the app.')
  }
  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY?.trim()
  if (!vapidKey) throw new Error('Push notifications are not configured. Add the Firebase Web Push key in .env.local.')

  const messaging = await import('firebase/messaging')
  if (!(await messaging.isSupported())) {
    throw new Error('This browser does not support push notifications. Ruben can still save briefings in the app.')
  }
  const permission = await window.Notification.requestPermission()
  if (permission !== 'granted') {
    throw new Error(permission === 'denied'
      ? 'Notifications are blocked in browser settings. Allow them there, then enable this setting again.'
      : 'Notification permission was not granted.')
  }

  const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js')
  const token = await messaging.getToken(messaging.getMessaging(getFirebaseApp()), {
    vapidKey,
    serviceWorkerRegistration: registration,
  })
  if (!token) throw new Error('Firebase did not provide a browser notification token.')
  await updateDeviceTokens('register', token)
}

export async function disablePushNotifications() {
  await updateDeviceTokens('clear')
  if (typeof window === 'undefined' || !('Notification' in window)) return
  const messaging = await import('firebase/messaging')
  if (await messaging.isSupported()) {
    await messaging.deleteToken(messaging.getMessaging(getFirebaseApp()))
  }
}

export function subscribeToNotifications(userId, onData, onError) {
  let active = true
  let unsubscribe = () => {}
  Promise.all([import('firebase/firestore'), getFirestoreDb()])
    .then(([firestore, db]) => {
      if (!active) return
      const userQuery = firestore.query(
        firestore.collection(db, 'notifications'),
        firestore.where('userId', '==', userId),
        firestore.orderBy('createdAt', 'desc'),
        firestore.limit(30),
      )
      unsubscribe = firestore.onSnapshot(userQuery, (snapshot) => {
        const notifications = snapshot.docs
          .map((document) => ({ ...document.data(), id: document.id }))
        onData(notifications)
      }, onError)
    })
    .catch((error) => {
      if (active) onError(error)
    })
  return () => {
    active = false
    unsubscribe()
  }
}

export async function markNotificationRead(notificationId) {
  if (typeof notificationId !== 'string' || !notificationId.trim()) {
    throw new TypeError('A notification ID is required.')
  }
  const [{ doc, serverTimestamp, updateDoc }, db] = await Promise.all([
    import('firebase/firestore'),
    getFirestoreDb(),
  ])
  return updateDoc(doc(db, 'notifications', notificationId), { readAt: serverTimestamp() })
}
