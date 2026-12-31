import process from 'node:process'

function formatDate(offsetDays) {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

async function seed() {
  const userId = process.argv[2]
  if (
    typeof userId !== 'string' ||
    !userId.trim() ||
    userId.length > 128 ||
    /[\\/]/.test(userId)
  ) {
    throw new Error('Pass the signed-in Auth Emulator user ID as the first argument.')
  }

  process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080'
  process.env.GCLOUD_PROJECT = process.env.GCLOUD_PROJECT || 'ruben-app-48493'

  const [{ initializeApp }, { FieldValue, getFirestore }] = await Promise.all([
    import('firebase-admin/app'),
    import('firebase-admin/firestore'),
  ])
  const app = initializeApp({ projectId: process.env.GCLOUD_PROJECT })
  try {
    const db = getFirestore(app)
    const batch = db.batch()
    const timestamp = FieldValue.serverTimestamp()

    const tasks = [
      { title: 'Review lecture notes', priority: 'high' },
      { title: 'Prepare questions for study group', priority: 'medium' },
      { title: 'Take a short walk', priority: 'low' },
    ]
    tasks.forEach((task, index) => {
      batch.set(db.collection('tasks').doc(`local-seed-${userId}-task-${index + 1}`), {
        ...task,
        userId,
        completed: false,
        createdAt: timestamp,
        updatedAt: timestamp,
      })
    })

    const exams = [
      { title: 'Biology: Cell Systems', code: 'BIO-204', dayOffset: 3, time: '09:00' },
      { title: 'Statistics: Probability', code: 'STA-110', dayOffset: 8, time: '13:30' },
    ]
    exams.forEach((exam, index) => {
      batch.set(db.collection('examTimetable').doc(`local-seed-${userId}-exam-${index + 1}`), {
        userId,
        title: exam.title,
        code: exam.code,
        date: formatDate(exam.dayOffset),
        time: exam.time,
        duration: 120,
        detail: 'Seeded emulator example',
      })
    })

    await batch.commit()
    console.log('Seeded 3 sample tasks and 2 exams in the Firestore emulator.')
  } finally {
    await app.delete()
  }
}

seed().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
