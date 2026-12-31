import { CalendarDays, Check, ListTodo } from 'lucide-react'
import Pill from '@/components/ui/Pill'
import { useTasks } from '@/hooks/useTasks'

function formatExamDate(exam) {
  const date = new Date(`${exam.date}T${exam.time}`)
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(date)
}

export default function Offline() {
  const { tasks, exams, tasksLoading, examsLoading } = useTasks()

  return (
    <section className="offline-page" aria-labelledby="offline-title">
      <header className="offline-page__header">
        <div>
          <Pill variant="error" role="status" aria-label="Offline mode">
            OFFLINE
          </Pill>
          <h1 id="offline-title">Your saved plan</h1>
          <p>Showing the latest tasks and timetable saved on this device.</p>
        </div>
      </header>

      <div className="offline-page__grid">
        <section className="offline-panel" aria-labelledby="offline-tasks-title">
          <h2 id="offline-tasks-title"><ListTodo size={18} aria-hidden="true" /> Tasks</h2>
          {tasksLoading ? (
            <p role="status">Loading saved tasks…</p>
          ) : tasks.length ? (
            <ul>
              {tasks.map((task) => (
                <li key={task.id} className={task.completed ? 'is-complete' : ''}>
                  <span aria-hidden="true">{task.completed ? <Check size={15} /> : '·'}</span>
                  <span>{task.title}</span>
                  <span className="offline-page__meta">{task.priority}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>No tasks have been saved for offline use yet.</p>
          )}
        </section>

        <section className="offline-panel" aria-labelledby="offline-exams-title">
          <h2 id="offline-exams-title"><CalendarDays size={18} aria-hidden="true" /> Exam timetable</h2>
          {examsLoading ? (
            <p role="status">Loading saved timetable…</p>
          ) : exams.length ? (
            <ul>
              {exams.map((exam) => (
                <li key={exam.id}>
                  <span>{exam.title}</span>
                  <span className="offline-page__meta">
                    <time dateTime={`${exam.date}T${exam.time}`}>
                      {formatExamDate(exam)} · {exam.time}
                    </time>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p>No exam timetable has been saved for offline use yet.</p>
          )}
        </section>
      </div>
    </section>
  )
}
