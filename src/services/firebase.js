import { getApp, getApps, initializeApp } from 'firebase/app'

const requiredConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}
const useEmulators = import.meta.env.VITE_USE_EMULATORS === 'true'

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

let firebaseAuthPromise
let firestoreDbPromise
let firebaseFunctionsPromise

export async function getFirebaseServices() {
  const app = getFirebaseApp()
  const [{ GoogleAuthProvider }, auth, db] = await Promise.all([
    import('firebase/auth'),
    getFirebaseAuth(),
    getFirestoreDb(),
  ])
  return {
    app,
    auth,
    googleProvider: new GoogleAuthProvider(),
    db,
  }
}

export async function getFirebaseAuth() {
  const app = getFirebaseApp()
  if (!firebaseAuthPromise) {
    firebaseAuthPromise = import('firebase/auth')
      .then(({ connectAuthEmulator, getAuth }) => {
        const auth = getAuth(app)
        if (useEmulators) {
          connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
        }
        return auth
      })
      .catch((error) => {
        firebaseAuthPromise = undefined
        throw error
      })
  }
  return firebaseAuthPromise
}

export async function getFirestoreDb() {
  const app = getFirebaseApp()
  if (!firestoreDbPromise) {
    firestoreDbPromise = import('firebase/firestore')
      .then(({ connectFirestoreEmulator, getFirestore }) => {
        const db = getFirestore(app)
        if (useEmulators) connectFirestoreEmulator(db, '127.0.0.1', 8080)
        return db
      })
      .catch((error) => {
        firestoreDbPromise = undefined
        throw error
      })
  }
  return firestoreDbPromise
}

export async function getFirebaseFunctions() {
  const app = getFirebaseApp()
  if (!firebaseFunctionsPromise) {
    firebaseFunctionsPromise = import('firebase/functions')
      .then(({ connectFunctionsEmulator, getFunctions }) => {
        const functions = getFunctions(app, 'us-central1')
        if (useEmulators) connectFunctionsEmulator(functions, '127.0.0.1', 5001)
        return functions
      })
      .catch((error) => {
        firebaseFunctionsPromise = undefined
        throw error
      })
  }
  return firebaseFunctionsPromise
}
