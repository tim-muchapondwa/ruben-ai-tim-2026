import { FieldValue } from 'firebase-admin/firestore'

const priorities = new Set(['low', 'medium', 'high'])

export async function addTask(db, userId, args) {
  const title = typeof args.title === 'string' ? args.title.trim() : ''
  const priority = args.priority
  if (!title || title.length > 200) {
    throw new Error('Task titles must contain between 1 and 200 characters.')
  }
  if (!priorities.has(priority)) throw new Error('Task priority must be low, medium, or high.')

  const reference = await db.collection('tasks').add({
    userId,
    title,
    priority,
    completed: false,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  })

  return { id: reference.id, title, priority }
}
