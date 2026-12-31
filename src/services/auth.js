import { getFirebaseServices } from './firebase'
import { defaultRoutineSettings } from '@/lib/routineSettings'

export async function signInWithGoogle() {
  const [{ signInWithPopup }, { doc, runTransaction, serverTimestamp }, services] = await Promise.all([
    import('firebase/auth'),
    import('firebase/firestore'),
    getFirebaseServices(),
  ])
  const result = await signInWithPopup(services.auth, services.googleProvider)
  const { user } = result
  const { db } = services
  const userRef = doc(db, 'users', user.uid)

  await runTransaction(db, async (transaction) => {
    const userSnapshot = await transaction.get(userRef)
    transaction.set(userRef, {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
      updatedAt: serverTimestamp(),
      ...(!userSnapshot.exists() && { createdAt: serverTimestamp() }),
      ...(!userSnapshot.get('routineSettings') && { routineSettings: defaultRoutineSettings }),
    }, { merge: true })
  })

  return user
}

export async function signOutUser() {
  const { signOut } = await import('firebase/auth')
  const { auth } = await getFirebaseServices()
  return signOut(auth)
}
