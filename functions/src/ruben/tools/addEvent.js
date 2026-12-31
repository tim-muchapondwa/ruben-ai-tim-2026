import { randomUUID } from 'node:crypto'
import { FieldValue } from 'firebase-admin/firestore'
import { getGoogleCalendarStatus } from '../../integrations/google.js'

const dateTimePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/

export async function addEvent(db, userId, args, { conversationId }) {
  const title = typeof args.title === 'string' ? args.title.trim() : ''
  const start = typeof args.start === 'string' ? args.start : ''
  const end = typeof args.end === 'string' ? args.end : ''
  const description = typeof args.description === 'string' ? args.description.trim() : ''
  const location = typeof args.location === 'string' ? args.location.trim() : ''
  const timeZone = typeof args.timeZone === 'string' ? args.timeZone.trim() : ''

  if (!title || title.length > 200) throw new Error('Event titles must contain between 1 and 200 characters.')
  if (
    !dateTimePattern.test(start) ||
    !dateTimePattern.test(end) ||
    !Number.isFinite(Date.parse(start)) ||
    !Number.isFinite(Date.parse(end)) ||
    Date.parse(end) <= Date.parse(start)
  ) {
    throw new Error('Calendar events require a valid start and end time with a timezone.')
  }
  if (description.length > 1000 || location.length > 200) {
    throw new Error('Event descriptions and locations are too long.')
  }
  if (!(await getGoogleCalendarStatus(db, userId)).connected) {
    return { connected: false, confirmationRequired: false }
  }

  const event = { title, start, end, description, location, timeZone }
  const confirmationId = randomUUID()
  await db.collection('conversations')
    .doc(conversationId)
    .collection('pendingCalendarEvents')
    .doc(confirmationId)
    .set({
      userId,
      event,
      status: 'pending',
      createdAt: FieldValue.serverTimestamp(),
      expiresAt: Date.now() + 15 * 60 * 1000,
    })

  return { connected: true, confirmationRequired: true, confirmationId, event }
}
