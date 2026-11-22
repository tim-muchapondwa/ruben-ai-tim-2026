import { getFirebaseAuth } from './firebase'

let state = { user: null, loading: true, error: null }
let started = false
const listeners = new Set()

function publish(nextState) {
  state = nextState
  listeners.forEach((listener) => listener())
}

async function startAuthListener() {
  if (started) return
  started = true

  try {
    const { onAuthStateChanged } = await import('firebase/auth')
    onAuthStateChanged(
      await getFirebaseAuth(),
      (user) => publish({ user, loading: false, error: null }),
      (error) => publish({ user: null, loading: false, error: error.message }),
    )
  } catch (error) {
    publish({ user: null, loading: false, error: error.message })
  }
}

export function subscribeAuthState(listener) {
  listeners.add(listener)
  void startAuthListener()
  return () => listeners.delete(listener)
}

export function getAuthState() {
  return state
}
