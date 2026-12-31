import { withFeedCache } from '../../integrations/cache.js'

async function loadSearch(query, apiKey) {
  if (!apiKey) throw new Error('Web search is not configured on the server.')
  const response = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: `Search the web for: ${query}. Summarize the most relevant current information concisely.` }] }],
        tools: [{ googleSearch: {} }],
        generationConfig: { temperature: 0.2 },
      }),
      signal: AbortSignal.timeout(30_000),
    },
  )
  const body = await response.json()
  if (!response.ok) {
    throw new Error(`Google Search request failed (${response.status}): ${body.error?.message || response.statusText}.`)
  }
  const answer = (body.candidates?.[0]?.content?.parts ?? [])
    .map((part) => part.text ?? '')
    .join('')
    .trim()
  if (!answer) throw new Error('Google Search returned no summary.')

  const sources = (body.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [])
    .map((chunk) => chunk.web)
    .filter((source) => source?.uri?.startsWith('https://'))
    .map((source) => ({ title: source.title || source.uri, url: source.uri }))
    .slice(0, 5)
  return { answer, sources }
}

export async function searchWeb(db, userId, args, context) {
  const query = typeof args.query === 'string' ? args.query.trim() : ''
  if (!query || query.length > 300) throw new Error('Give web search a query of 1 to 300 characters.')
  return withFeedCache(
    db,
    userId,
    'web-search',
    query.toLowerCase(),
    () => loadSearch(query, context.geminiApiKey),
  )
}
