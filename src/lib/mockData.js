export const mockData = {
  events: [
    { id: 'morning-review', time: '09:00', title: 'Morning review', detail: 'Plan the day', duration: '30 min' },
    { id: 'focus-block', time: '10:30', title: 'Focus block', detail: 'Project work', duration: '90 min' },
    { id: 'lunch-break', time: '12:30', title: 'Lunch break', detail: 'Take a proper pause', duration: '45 min' },
    { id: 'study-session', time: '15:00', title: 'Study session', detail: 'Review today’s notes', duration: '60 min' },
    { id: 'evening-walk', time: '17:30', title: 'Evening walk', detail: 'A little time outside', duration: '30 min' },
    { id: 'evening-reset', time: '22:00', title: 'Evening reset', detail: 'Wind down for tomorrow', duration: '20 min' },
  ],
  briefing: {
    summary: 'A steady day with time for focused work and a proper reset.',
    highlights: [
      'Protect your focus block before lunch.',
      'Keep the study session light and consistent.',
      'Leave a little space to wind down tonight.',
    ],
  },
  routines: [
    { id: 'morning', label: 'Morning', completed: 3, total: 4 },
    { id: 'focus', label: 'Focus', completed: 2, total: 3 },
    { id: 'wellbeing', label: 'Wellbeing', completed: 1, total: 3 },
  ],
}

export const feedMockData = [
  {
    id: 'match-live',
    type: 'sports',
    title: 'Arsenal vs. Liverpool',
    detail: 'Premier League · Emirates Stadium',
    minute: 67,
    score: '2 – 1',
    live: true,
    reason: 'You follow Arsenal and asked for close-match updates.',
  },
  {
    id: 'learn-memory',
    type: 'learning',
    title: 'Why sleep helps memory stick',
    detail: 'A short read · 4 min',
    reason: 'You have been reviewing how memory works.',
  },
  {
    id: 'culture-film',
    type: 'culture',
    title: 'A quieter kind of science fiction',
    detail: 'Film · 8 min',
    reason: 'Picked from your interest in thoughtful films.',
  },
  {
    id: 'sports-recap',
    type: 'sports',
    title: 'Weekend fixtures worth a look',
    detail: 'Football · 3 matches',
    reason: 'Based on the teams you follow.',
  },
]

export const learnMockData = {
  topic: {
    category: 'TODAY’S NEW THING',
    title: 'The Zeigarnik effect',
    summary: 'Unfinished tasks tend to stay active in your mind. A tiny next step can make them easier to put down.',
    readTime: '3 MIN',
  },
  quiz: {
    question: 'What does the Zeigarnik effect describe?',
    options: [
      'Why unfinished tasks are easier to remember',
      'How sleep removes every memory',
      'Why multitasking improves focus',
    ],
    answer: 0,
    explanation: 'Open loops often stay more memorable than completed tasks.',
  },
  dueCount: 4,
  streak: [true, true, false, true, true, true, false, true, true, true, true, false, true, true],
}

export const mediaMockData = {
  track: {
    title: 'Weightless',
    artist: 'Marconi Union',
    album: 'Ambient focus',
    elapsed: 92,
    duration: 480,
  },
  videos: [
    { id: 'video-focus', title: 'A gentle guide to deep focus', channel: 'The Quiet Lab', duration: '8:24', category: 'Focus' },
    { id: 'video-space', title: 'How we map distant worlds', channel: 'Open Science', duration: '12:06', category: 'Science' },
    { id: 'video-design', title: 'Designing for a slower internet', channel: 'Good Systems', duration: '6:41', category: 'Culture' },
  ],
}

export const integrationsMockData = [
  { id: 'calendar', name: 'Google Calendar', connected: true, permission: 'Read your events and add new events when you ask.' },
  { id: 'spotify', name: 'Spotify', connected: true, permission: 'See what is playing and control playback when you ask.' },
  { id: 'youtube', name: 'YouTube', connected: false, permission: 'Find videos and save recommendations for later.' },
  { id: 'football', name: 'Football scores', connected: false, permission: 'Show fixtures and scores for teams you follow.' },
]

function toDateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addDays(date, amount) {
  const result = new Date(date)
  result.setDate(result.getDate() + amount)
  return result
}

export function getPlannerMockData(now = new Date()) {
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay())
  const dateAt = (offset) => toDateKey(addDays(weekStart, offset))

  return {
    events: [
      { id: 'planner-study-1', type: 'study', date: dateAt(0), time: '10:00', duration: 60, title: 'Biology review', detail: 'Cell structure and notes' },
      { id: 'planner-study-2', type: 'study', date: dateAt(1), time: '14:00', duration: 90, title: 'Focus block', detail: 'Project research' },
      { id: 'planner-meeting-1', type: 'event', date: dateAt(1), time: '11:00', duration: 60, title: 'Team check-in', detail: 'Weekly catch-up' },
      { id: 'planner-study-3', type: 'study', date: dateAt(2), time: '09:30', duration: 90, title: 'Chemistry practice', detail: 'Stoichiometry problems' },
      { id: 'planner-study-4', type: 'study', date: dateAt(3), time: '15:00', duration: 60, title: 'Reading hour', detail: 'Chapter 6' },
      { id: 'planner-study-5', type: 'study', date: dateAt(4), time: '14:00', duration: 60, title: 'Exam review', detail: 'Practice questions' },
      { id: 'planner-study-6', type: 'study', date: dateAt(5), time: '10:30', duration: 90, title: 'Project focus', detail: 'Draft the outline' },
      { id: 'planner-event-1', type: 'event', date: dateAt(6), time: '12:00', duration: 60, title: 'Lunch with Sam', detail: 'Catch up' },
    ],
    suggestion: {
      id: 'suggestion-study',
      title: 'Add a short study block',
      description: 'A focused 45 minutes tomorrow could make your exam prep feel lighter.',
      date: dateAt(1),
      time: '16:00',
      duration: 45,
    },
  }
}

export function getNextEvent(now = new Date(), events = mockData.events) {
  const currentMinutes = now.getHours() * 60 + now.getMinutes()

  return events.find((event) => {
    const [hours, minutes] = event.time.split(':').map(Number)
    return hours * 60 + minutes >= currentMinutes
  }) ?? null
}
