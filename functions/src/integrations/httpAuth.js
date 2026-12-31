import { getAuth } from 'firebase-admin/auth'

export async function authenticateRequest(request, response, service) {
  const token = request.get('authorization')?.match(/^Bearer (.+)$/i)?.[1]
  if (!token) {
    response.status(401).json({ error: `Sign in before using ${service}.` })
    return null
  }
  try {
    return await getAuth().verifyIdToken(token)
  } catch (error) {
    console.warn(`${service} rejected an invalid Firebase ID token.`, error)
    response.status(401).json({ error: 'Your sign-in has expired. Please sign in again.' })
    return null
  }
}
