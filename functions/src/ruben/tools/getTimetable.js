export async function getExamTimetable(db, userId) {
  const snapshot = await db.collection('examTimetable')
    .where('userId', '==', userId)
    .limit(100)
    .get()

  const exams = snapshot.docs
    .map((document) => {
      const { title, date, time, duration, code, detail } = document.data()
      return {
        id: document.id,
        title,
        date,
        time,
        duration,
        ...(code && { code }),
        ...(detail && { detail }),
      }
    })
    .sort((left, right) => `${left.date}T${left.time}`.localeCompare(`${right.date}T${right.time}`))

  return { exams }
}
