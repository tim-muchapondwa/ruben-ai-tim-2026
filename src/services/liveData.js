import { getFirebaseAuth } from './firebase'

function functionUrl(projectId) {
  const configuredUrl = import.meta.env.VITE_LIVE_DATA_FUNCTION_URL?.trim()
  return configuredUrl || `https://us-central1-${projectId}.cloudfunctions.net/liveData`
}

export async function requestLiveData(action) {
  const auth = await getFirebaseAuth()
  const user = auth.currentUser
  if (!user) throw new Error('Sign in before loading live data.')

  const response = await fetch(functionUrl(auth.app.options.projectId), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await user.getIdToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ action }),
  })
  const text = await response.text()
  let payload
  try {
    payload = text ? JSON.parse(text) : {}
  } catch {
    throw new Error('The live data service returned an unreadable response.')
  }
  if (!response.ok) throw new Error(payload.error || 'Live data is unavailable.')
  return payload
}

export function getIntegrationStatus() {
  return requestLiveData('status')
}
