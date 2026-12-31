import { FieldValue } from 'firebase-admin/firestore'
import { randomUUID } from 'node:crypto'
import { streamGeminiTurn } from './gemini.js'
import { formatToolResult } from './toolTrace.js'
import { tools } from './tools/index.js'

function emit(response, event) {
  if (!response.writableEnded && !response.destroyed) {
    response.write(`data: ${JSON.stringify(event)}\n\n`)
  }
}

async function loadConversation(db, userId, conversationId, prompt) {
  const conversation = db.collection('conversations').doc(conversationId)
  const existing = await conversation.get()
  if (existing.exists && existing.get('userId') !== userId) {
    throw new Error('Conversation does not belong to the signed-in user.')
  }

  const messages = await conversation.collection('messages')
    .orderBy('createdAt', 'desc')
    .limit(20)
    .get()
  const history = messages.docs.reverse().map((document) => {
    const message = document.data()
    return { role: message.role === 'assistant' ? 'model' : 'user', parts: [{ text: message.content }] }
  })

  await conversation.set({
    userId,
    updatedAt: FieldValue.serverTimestamp(),
    ...(!existing.exists && {
      createdAt: FieldValue.serverTimestamp(),
      title: prompt.slice(0, 80),
    }),
  }, { merge: true })
  await conversation.collection('messages').add({
    role: 'user',
    content: prompt,
    createdAt: FieldValue.serverTimestamp(),
  })

  return { conversation, history }
}

export async function runBrain({
  db,
  userId,
  conversationId,
  prompt,
  timeZone,
  apiKey,
  googleClientId,
  googleClientSecret,
  footballApiKey,
  youtubeApiKey,
  spotifyClientId,
  spotifyClientSecret,
  response,
  signal,
}) {
  const { conversation, history } = await loadConversation(db, userId, conversationId, prompt)
  const contents = [...history, { role: 'user', parts: [{ text: prompt }] }]
  const traces = []
  let responseText = ''

  for (let turnNumber = 0; turnNumber < 5; turnNumber += 1) {
    const turn = await streamGeminiTurn({
      contents,
      apiKey,
      timeZone,
      signal,
      tools,
      onText: (text) => {
        responseText += text
        emit(response, { type: 'text', text })
      },
    })

    if (!turn.functionCalls.length) {
      if (!responseText.trim()) throw new Error('Gemini returned an empty reply.')
      await conversation.collection('messages').add({
        role: 'assistant',
        content: responseText,
        traces,
        createdAt: FieldValue.serverTimestamp(),
      })
      await conversation.set({ updatedAt: FieldValue.serverTimestamp() }, { merge: true })
      return
    }

    contents.push({ role: 'model', parts: turn.parts })
    const functionResponses = []
    for (const call of turn.functionCalls) {
      const tool = tools[call.name]
      if (!tool) throw new Error(`Gemini requested an unsupported tool: ${call.name}`)

      const traceId = randomUUID()
      const trace = { id: traceId, title: tool.title, result: 'Running', details: [] }
      traces.push(trace)
      emit(response, {
        type: 'trace',
        trace,
      })
      try {
        const result = await tool.execute(db, userId, call.args, {
          conversationId,
          clientId: googleClientId,
          clientSecret: googleClientSecret,
          geminiApiKey: apiKey,
          footballApiKey,
          youtubeApiKey,
          spotifyClientId,
          spotifyClientSecret,
        })
        if (result.confirmationRequired) {
          emit(response, {
            type: 'confirmation',
            confirmation: {
              id: result.confirmationId,
              ...result.event,
              status: 'pending',
            },
          })
        }
        const completedTrace = { id: traceId, title: tool.title, ...formatToolResult(call.name, result) }
        traces[traces.length - 1] = completedTrace
        emit(response, {
          type: 'trace',
          trace: completedTrace,
        })
        if (result.sources?.length) {
          emit(response, { type: 'sources', sources: result.sources })
        }
        functionResponses.push({ functionResponse: { name: call.name, response: result } })
      } catch (error) {
        const message = error.message || 'The requested action could not be completed.'
        const failedTrace = {
          id: traceId,
          title: tool.title,
          result: 'Failed',
          details: [message],
        }
        traces[traces.length - 1] = failedTrace
        emit(response, {
          type: 'trace',
          trace: failedTrace,
        })
        functionResponses.push({
          functionResponse: {
            name: call.name,
            response: { error: message },
          },
        })
      }
    }
    contents.push({ role: 'user', parts: functionResponses })
  }

  throw new Error('Gemini exceeded the tool-call limit for one message.')
}
