import { readGoogleCalendarEvents } from '../integrations/google.js'
import { systemPrompt } from '../ruben/systemPrompt.js'

function plusDays(date, amount) {
  const next = new Date(`${date}T00:00:00Z`)
  next.setUTCDate(next.getUTCDate() + amount)
  return next.toISOString().slice(0, 10)
}

function clip(value, maximum = 240) {
  return typeof value === 'string' ? value.trim().slice(0, maximum) : ''
}

function calendarDateTime(start, timeZone) {
  const date = new Date(start)
  if (!Number.isFinite(date.getTime())) return { date: '', time: '' }
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}`,
  }
}

export async function loadBriefingContext(db, userId, date, timeZone, clientId, clientSecret) {
  const [tasksSnapshot, eventsSnapshot, examsSnapshot, feedSnapshot, googleCalendar] = await Promise.all([
    db.collection('tasks').where('userId', '==', userId).limit(100).get(),
    db.collection('events').where('userId', '==', userId).limit(200).get(),
    db.collection('examTimetable').where('userId', '==', userId).limit(100).get(),
    db.collection('feedItems').where('userId', '==', userId).limit(100).get(),
    readGoogleCalendarEvents(db, userId, clientId, clientSecret, { includeOngoing: true }),
  ])
  const weekEnd = plusDays(date, 7)
  const examEnd = plusDays(date, 30)
  const tasks = tasksSnapshot.docs.map((document) => {
    const task = document.data()
    return { title: clip(task.title), priority: task.priority, completed: task.completed === true }
  }).filter((task) => task.title)
  const localEvents = eventsSnapshot.docs.map((document) => document.data())
    .filter((event) => (
      event.deleted !== true &&
      typeof event.date === 'string' &&
      event.date >= date &&
      event.date <= weekEnd
    ))
    .map((event) => ({ date: event.date, time: event.time, title: clip(event.title) }))
  const googleEvents = googleCalendar.events.map((event) => ({
    ...(event.allDay
      ? { date: event.start, time: 'all day' }
      : calendarDateTime(event.start, timeZone)),
    title: clip(event.title),
  })).filter((event) => event.title && event.date >= date && event.date <= weekEnd)
  const exams = examsSnapshot.docs.map((document) => document.data())
    .filter((exam) => typeof exam.date === 'string' && exam.date >= date && exam.date <= examEnd)
    .map((exam) => ({ date: exam.date, time: exam.time, title: clip(exam.title) }))
  const topFeedItems = feedSnapshot.docs.map((document) => document.data())
    .map((item) => ({
      title: clip(item.title || item.name || item.headline),
      detail: clip(item.detail || item.summary || item.description),
      rank: Number(item.rank ?? item.relevance ?? item.score ?? 0),
      createdAt: item.createdAt?.toMillis?.() ?? 0,
    }))
    .filter((item) => item.title)
    .sort((left, right) => right.rank - left.rank || right.createdAt - left.createdAt)
    .slice(0, 5)
    .map(({ title, detail }) => ({ title, detail }))

  return {
    date,
    tasks: tasks.slice(0, 30),
    calendar: [...localEvents, ...googleEvents].slice(0, 30),
    exams,
    topFeedItems,
  }
}

export async function generateBriefing(kind, context, apiKey) {
  const response = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{
            text: `${systemPrompt}\n\nFor this scheduled ${kind === 'morning' ? 'morning briefing' : 'evening review'}, use only the supplied data. Return concise JSON and do not claim actions were taken.`,
          }],
        },
        contents: [{
          role: 'user',
          parts: [{
            text: `Create a calm, concise ${kind === 'morning' ? 'look ahead' : 'review'} for ${context.date}. Give one short summary and three to five useful highlights. Use only relevant supplied data; say plainly when a section is empty.\n\n${JSON.stringify(context)}`,
          }],
        }],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 512,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              summary: { type: 'STRING' },
              highlights: { type: 'ARRAY', items: { type: 'STRING' } },
            },
            required: ['summary', 'highlights'],
          },
        },
      }),
    },
  )
  const body = await response.text()
  let payload
  try {
    payload = body ? JSON.parse(body) : {}
  } catch {
    throw new Error('Gemini returned an invalid briefing response.')
  }
  if (!response.ok) {
    throw new Error(`Gemini briefing request failed (${response.status}): ${payload.error?.message || response.statusText}.`)
  }
  const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('')
  let briefing
  try {
    briefing = JSON.parse(text)
  } catch {
    throw new Error('Gemini returned an unreadable briefing.')
  }
  if (
    typeof briefing.summary !== 'string' ||
    !briefing.summary.trim() ||
    !Array.isArray(briefing.highlights) ||
    briefing.highlights.some((item) => typeof item !== 'string')
  ) {
    throw new Error('Gemini returned an incomplete briefing.')
  }
  return {
    summary: clip(briefing.summary, 500),
    highlights: briefing.highlights.slice(0, 5).map((item) => clip(item, 200)).filter(Boolean),
  }
}
