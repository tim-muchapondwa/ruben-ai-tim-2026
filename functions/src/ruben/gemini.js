import { systemPrompt } from './systemPrompt.js'

function mergeArguments(previous, next) {
  if (typeof previous === 'string' && typeof next === 'string') {
    if (previous.startsWith(next)) return previous
    if (next.startsWith(previous)) return next
    let overlap = Math.min(previous.length, next.length)
    while (overlap > 0 && !previous.endsWith(next.slice(0, overlap))) overlap -= 1
    return previous + next.slice(overlap)
  }

  if (
    previous && next &&
    typeof previous === 'object' && typeof next === 'object' &&
    !Array.isArray(previous) && !Array.isArray(next)
  ) {
    const merged = { ...previous }
    for (const [key, value] of Object.entries(next)) {
      merged[key] = key in merged ? mergeArguments(merged[key], value) : value
    }
    return merged
  }

  return next
}

export async function streamGeminiTurn({ contents, apiKey, timeZone, signal, tools, onText }) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse'
  const userTimeZone = timeZone || 'Africa/Johannesburg'
  const currentLocalTime = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'full',
    timeStyle: 'long',
    timeZone: userTimeZone,
  }).format(new Date())
  const modelResponse = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{
          text: `${systemPrompt}\n\nThe user's current local date and time is ${currentLocalTime}.`,
        }],
      },
      contents,
      tools: [{
        functionDeclarations: Object.entries(tools).map(([name, tool]) => ({
          name,
          description: tool.description,
          parameters: tool.parameters,
        })),
      }],
    }),
    signal,
  })

  if (!modelResponse.ok) {
    const errorBody = await modelResponse.text()
    throw new Error(`Gemini request failed (${modelResponse.status}): ${errorBody}`)
  }
  if (!modelResponse.body) throw new Error('Gemini returned no response stream.')

  const reader = modelResponse.body.getReader()
  const decoder = new TextDecoder()
  const calls = new Map()
  let text = ''
  let buffer = ''

  function readBlock(block) {
    const data = block
      .split(/\r?\n/)
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trim())
      .join('\n')
    if (!data || data === '[DONE]') return

    const chunk = JSON.parse(data)
    for (const candidate of chunk.candidates ?? []) {
      let callIndex = 0
      for (const part of candidate.content?.parts ?? []) {
        if (typeof part.text === 'string' && part.text) {
          text += part.text
          onText(part.text)
        }
        if (part.functionCall?.name) {
          const { name, args = {} } = part.functionCall
          const key = `${name}:${callIndex}`
          callIndex += 1
          const prior = calls.get(key)
          calls.set(key, {
            name,
            args: prior ? mergeArguments(prior.args, args) : args,
          })
        }
      }
    }
  }

  while (true) {
    const { done, value } = await reader.read()
    buffer += decoder.decode(value ?? new Uint8Array(), { stream: !done })
    const blocks = buffer.split(/\r?\n\r?\n/)
    buffer = blocks.pop() ?? ''
    blocks.forEach(readBlock)
    if (done) break
  }
  if (buffer.trim()) readBlock(buffer)

  const functionCalls = [...calls.values()]
  const parts = []
  if (text) parts.push({ text })
  for (const call of functionCalls) {
    parts.push({ functionCall: { name: call.name, args: call.args } })
  }
  return { text, functionCalls, parts }
}
