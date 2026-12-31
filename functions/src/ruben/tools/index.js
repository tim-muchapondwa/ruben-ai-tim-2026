import { addEvent } from './addEvent.js'
import { addTask } from './addTask.js'
import { getAnime } from './getAnime.js'
import { getExamTimetable } from './getTimetable.js'
import { getScores } from './getScores.js'
import { getYoutubePicks } from './getYoutubePicks.js'
import { playMusic } from './playMusic.js'
import { readCalendar } from './readCalendar.js'
import { searchWeb } from './searchWeb.js'
import { summarizePage } from './summarizePage.js'

export const tools = {
  read_calendar: {
    title: 'CHECKING GOOGLE CALENDAR',
    description: 'Read upcoming events from the signed-in user’s Google Calendar.',
    parameters: { type: 'OBJECT', properties: {} },
    execute: readCalendar,
  },
  add_event: {
    title: 'REQUESTING EVENT CONFIRMATION',
    description: 'Request explicit user confirmation before creating a Google Calendar event.',
    parameters: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING', description: 'A short event title.' },
        start: { type: 'STRING', description: 'Start date-time in RFC 3339 format with timezone offset.' },
        end: { type: 'STRING', description: 'End date-time in RFC 3339 format with timezone offset.' },
        description: { type: 'STRING', description: 'Optional event description.' },
        location: { type: 'STRING', description: 'Optional event location.' },
        timeZone: { type: 'STRING', description: 'Optional IANA timezone name.' },
      },
      required: ['title', 'start', 'end'],
    },
    execute: addEvent,
  },
  get_exam_timetable: {
    title: 'CHECKING EXAM TIMETABLE',
    description: 'Read the signed-in user’s exam timetable.',
    parameters: { type: 'OBJECT', properties: {} },
    execute: getExamTimetable,
  },
  add_task: {
    title: 'ADDING TASK',
    description: 'Add a task to the signed-in user’s task list.',
    parameters: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING', description: 'A short, clear task title.' },
        priority: {
          type: 'STRING',
          enum: ['low', 'medium', 'high'],
          description: 'The task priority.',
        },
      },
      required: ['title', 'priority'],
    },
    execute: addTask,
  },
  get_scores: {
    title: 'CHECKING FOOTBALL SCORES',
    description: 'Read recent football scores and upcoming fixtures.',
    parameters: { type: 'OBJECT', properties: {} },
    execute: getScores,
  },
  get_anime: {
    title: 'CHECKING ANIME RELEASES',
    description: 'Read upcoming anime episode releases from AniList.',
    parameters: { type: 'OBJECT', properties: {} },
    execute: getAnime,
  },
  get_youtube_picks: {
    title: 'FINDING YOUTUBE PICKS',
    description: 'Find current science, technology, design, and culture videos.',
    parameters: { type: 'OBJECT', properties: {} },
    execute: getYoutubePicks,
  },
  play_music: {
    title: 'CONTROLLING SPOTIFY',
    description: 'Control Spotify playback for the signed-in user.',
    parameters: {
      type: 'OBJECT',
      properties: {
        control: {
          type: 'STRING',
          enum: ['play', 'pause', 'next', 'previous'],
          description: 'The playback action to perform.',
        },
      },
      required: ['control'],
    },
    execute: playMusic,
  },
  search_web: {
    title: 'SEARCHING THE WEB',
    description: 'Search current web sources for information and return a concise grounded summary.',
    parameters: {
      type: 'OBJECT',
      properties: { query: { type: 'STRING', description: 'What to search for.' } },
      required: ['query'],
    },
    execute: searchWeb,
  },
  summarize_page: {
    title: 'SUMMARIZING A WEB PAGE',
    description: 'Fetch and summarize a public HTTPS web page.',
    parameters: {
      type: 'OBJECT',
      properties: { url: { type: 'STRING', description: 'The public HTTPS URL of the page.' } },
      required: ['url'],
    },
    execute: summarizePage,
  },
}
