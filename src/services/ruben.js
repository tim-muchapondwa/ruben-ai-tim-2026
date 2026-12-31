import { getFirebaseAuth } from './firebase'

function functionUrl(projectId) {
  const configuredUrl = import.meta.env.VITE_RUBEN_FUNCTION_URL?.trim()
  return configuredUrl || `https://us-central1-${projectId}.cloudfunctions.net/ruben`
}

function parseEvent(block) {
  const data = block
    .split(/\r?\n/)
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trim())
    .join('\n')
  if (!data) return null

  try {
    return JSON.parse(data)
  } catch {
    throw new Error('Ruben sent an unreadable streaming response.')
  }
}

export async function* streamMessage(prompt, { signal, conversationId } = {}) {
  if (signal?.aborted) {
    throw signal.reason ?? new DOMException('The operation was aborted.', 'AbortError')
  }

  const auth = await getFirebaseAuth()
  const user = auth.currentUser
  if (!user) throw new Error('Sign in before messaging Ruben.')
  if (!conversationId) throw new Error('A conversation ID is required.')

  const token = await user.getIdToken()
  const response = await fetch(functionUrl(auth.app.options.projectId), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({
      prompt,
      conversationId,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    }),
    signal,
  })

  if (!response.ok) {
    const contentType = response.headers.get('content-type') ?? ''
    if (contentType.includes('application/json')) {
      const payload = await response.json()
      throw new Error(payload.error || `Ruben request failed with status ${response.status}.`)
    }
    const errorText = await response.text()
    throw new Error(errorText || `Ruben request failed with status ${response.status}.`)
  }
  if (!response.body) throw new Error('Ruben returned no streaming response.')

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    buffer += decoder.decode(value ?? new Uint8Array(), { stream: !done })
    const blocks = buffer.split(/\r?\n\r?\n/)
    buffer = blocks.pop() ?? ''

    for (const block of blocks) {
      const event = parseEvent(block)
      if (!event) continue
      if (event.type === 'error') throw new Error(event.message)
      if (
        event.type === 'text' ||
        event.type === 'trace' ||
        event.type === 'confirmation' ||
        event.type === 'sources'
      ) {
        yield event
      }
    }

    if (done) break
  }

  if (buffer.trim()) {
    const event = parseEvent(buffer)
    if (event?.type === 'error') throw new Error(event.message)
    if (
      event?.type === 'text' ||
      event?.type === 'trace' ||
      event?.type === 'confirmation' ||
      event?.type === 'sources'
    ) yield event
  }
}
