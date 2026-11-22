import { getFirestoreDb } from './firebase'

function compareCreatedAt(left, right) {
  return (right.createdAt?.toMillis?.() ?? 0) - (left.createdAt?.toMillis?.() ?? 0)
}

function compareExamDate(left, right) {
  return `${left.date}T${left.time}`.localeCompare(`${right.date}T${right.time}`)
}

function mapTask(document) {
  const task = { ...document.data(), id: document.id }
  if (
    typeof task.title !== 'string' ||
    !['low', 'medium', 'high'].includes(task.priority) ||
    typeof task.completed !== 'boolean'
  ) {
    throw new Error(`Task ${document.id} has invalid fields. Expected title, priority, and completed.`)
  }
  return task
}

function mapExam(document) {
  const exam = { ...document.data(), id: document.id, type: 'exam' }
  if (
    typeof exam.title !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(exam.date) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(exam.time) ||
    !Number.isFinite(exam.duration) ||
    exam.duration <= 0
  ) {
    throw new Error(`Exam ${document.id} has invalid fields. Expected title, date, time, and positive duration.`)
  }
  return exam
}

function subscribeToCollection(name, userId, mapDocument, compare, onData, onError) {
  let active = true
  let unsubscribe = () => {}

  Promise.all([import('firebase/firestore'), getFirestoreDb()])
    .then(([firestore, db]) => {
      if (!active) return
      const userQuery = firestore.query(
        firestore.collection(db, name),
        firestore.where('userId', '==', userId),
      )
      unsubscribe = firestore.onSnapshot(
        userQuery,
        (snapshot) => {
          try {
            onData(snapshot.docs.map(mapDocument).sort(compare))
          } catch (error) {
            onError(error)
          }
        },
        onError,
      )
    })
    .catch((error) => {
      if (active) onError(error)
    })

  return () => {
    active = false
    unsubscribe()
  }
}

export function subscribeToTasks(userId, onData, onError) {
  return subscribeToCollection('tasks', userId, mapTask, compareCreatedAt, onData, onError)
}

export function subscribeToExams(userId, onData, onError) {
  return subscribeToCollection('examTimetable', userId, mapExam, compareExamDate, onData, onError)
}

export async function createTask(userId, { title, priority }) {
  const { addDoc, collection, serverTimestamp } = await import('firebase/firestore')
  const cleanTitle = title.trim()
  if (!cleanTitle) throw new Error('Task title cannot be empty.')
  if (!['low', 'medium', 'high'].includes(priority)) throw new Error('Choose a valid task priority.')

  const db = await getFirestoreDb()
  const reference = await addDoc(collection(db, 'tasks'), {
    userId,
    title: cleanTitle,
    priority,
    completed: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return reference.id
}

export async function setTaskCompleted(taskId, completed) {
  const { doc, serverTimestamp, updateDoc } = await import('firebase/firestore')
  if (typeof completed !== 'boolean') throw new TypeError('Task completion must be a boolean.')
  return updateDoc(doc(await getFirestoreDb(), 'tasks', taskId), {
    completed,
    updatedAt: serverTimestamp(),
  })
}

export async function deleteTask(taskId) {
  if (typeof taskId !== 'string' || !taskId.trim()) {
    throw new TypeError('A task ID is required to delete a task.')
  }
  const { deleteDoc, doc } = await import('firebase/firestore')
  return deleteDoc(doc(await getFirestoreDb(), 'tasks', taskId))
}
