import { readGoogleCalendarEvents } from '../../integrations/google.js'

export async function readCalendar(db, userId, _args, credentials) {
  return readGoogleCalendarEvents(
    db,
    userId,
    credentials.clientId,
    credentials.clientSecret,
  )
}
