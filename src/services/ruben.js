const pause = (duration, signal) => new Promise((resolve, reject) => {
  if (signal?.aborted) {
    reject(signal.reason ?? new DOMException('The operation was aborted.', 'AbortError'))
    return
  }

  const onAbort = () => {
    window.clearTimeout(timer)
    reject(signal.reason ?? new DOMException('The operation was aborted.', 'AbortError'))
  }
  const timer = window.setTimeout(() => {
    signal?.removeEventListener('abort', onAbort)
    resolve()
  }, duration)
  signal?.addEventListener('abort', onAbort, { once: true })
})

const initialMessages = [
  {
    id: 'welcome',
    role: 'assistant',
    content: 'Hey, I’m here. I checked your calendar so we can make a little room for what matters today.',
    traces: [
      {
        id: 'welcome-calendar',
        title: 'CHECKING CALENDAR',
        result: '3 events',
        details: ['Morning review · 9:00 AM', 'Focus block · 10:30 AM', 'Study session · 3:00 PM'],
      },
    ],
    sources: [
      { id: 'welcome-calendar-source', label: 'Calendar', to: '/planner' },
      { id: 'welcome-day-source', label: 'Today’s plan', to: '/' },
    ],
  },
]

export function getInitialMessages() {
  return initialMessages.map((message) => ({
    ...message,
    traces: message.traces?.map((trace) => ({ ...trace, details: [...trace.details] })),
    sources: message.sources?.map((source) => ({ ...source })),
  }))
}

function getMockReply(prompt) {
  const normalized = prompt.toLowerCase()

  if (/calendar|schedule|today|plan|event/.test(normalized)) {
    return {
      trace: {
        title: 'CHECKING CALENDAR',
        result: '3 events',
        details: ['Morning review · 9:00 AM', 'Focus block · 10:30 AM', 'Study session · 3:00 PM'],
      },
      content: 'You have three things on the calendar today. Your focus block is at 10:30, with a study session later at 3. Want help making space around either one?',
      sources: [{ label: 'Today’s plan', to: '/planner' }],
    }
  }

  if (/focus|study|work|start/.test(normalized)) {
    return {
      trace: {
        title: 'CHECKING YOUR ROUTINES',
        result: '2 focus blocks',
        details: ['Focus block · 10:30 AM', 'Study session · 3:00 PM'],
      },
      content: 'A good place to start is your 10:30 focus block. Pick one small outcome for it, then give yourself a short reset before the next thing.',
      sources: [{ label: 'Routines', to: '/' }],
    }
  }

  return {
    content: 'I’m here to help you think it through. Tell me a little more about what would feel useful right now.',
    sources: [],
  }
}

export async function* streamMessage(prompt, { signal } = {}) {
  const reply = getMockReply(prompt)
  await pause(300, signal)

  if (reply.trace) {
    yield { type: 'trace', trace: { id: crypto.randomUUID(), ...reply.trace } }
    await pause(420, signal)
  }

  if (reply.sources.length) {
    yield { type: 'sources', sources: reply.sources }
  }

  const words = reply.content.split(/(\s+)/).filter(Boolean)
  for (const word of words) {
    await pause(32, signal)
    yield { type: 'text', text: word }
  }
}

export async function sendMessage(prompt, options) {
  const response = { content: '', traces: [], sources: [] }

  for await (const event of streamMessage(prompt, options)) {
    if (event.type === 'trace') response.traces.push(event.trace)
    if (event.type === 'sources') response.sources = event.sources
    if (event.type === 'text') response.content += event.text
  }

  return response
}
