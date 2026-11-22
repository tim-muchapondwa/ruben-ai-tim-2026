import { getApp, getApps, initializeApp } from 'firebase/app'

const requiredConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export function isFirebaseConfigured() {
  return Object.values(requiredConfig).every((value) => typeof value === 'string' && value.trim())
}

export function getFirebaseApp() {
  if (!isFirebaseConfigured()) {
    const missing = Object.entries(requiredConfig)
      .filter(([, value]) => !value?.trim())
      .map(([key]) => `VITE_FIREBASE_${key.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase()}`)
    throw new Error(`Firebase is not configured. Add ${missing.join(', ')} to your .env.local file.`)
  }

  const config = {
    ...requiredConfig,
    ...Object.fromEntries(
      Object.entries({
        storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
        messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      }).filter(([, value]) => value?.trim()),
    ),
  }

  return getApps().length ? getApp() : initializeApp(config)
}

let firebaseServicesPromise

export async function getFirebaseServices() {
  if (!firebaseServicesPromise) {
    const app = getFirebaseApp()
    firebaseServicesPromise = Promise.all([
      import('firebase/auth'),
      import('firebase/firestore'),
    ])
      .then(([{ getAuth, GoogleAuthProvider }, { getFirestore }]) => ({
        app,
        auth: getAuth(app),
        googleProvider: new GoogleAuthProvider(),
        db: getFirestore(app),
      }))
      .catch((error) => {
        firebaseServicesPromise = undefined
        throw error
      })
  }
  return firebaseServicesPromise
}

export async function getFirebaseAuth() {
  return (await getFirebaseServices()).auth
}

export async function getFirestoreDb() {
  return (await getFirebaseServices()).db
}
