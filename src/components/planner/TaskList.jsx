import { useState } from 'react'
import { ListTodo, Plus } from 'lucide-react'
import Button from '@/components/ui/Button'
import EmptyState from '@/components/ui/EmptyState'
import GlassPanel from '@/components/ui/GlassPanel'
import Skeleton from '@/components/ui/Skeleton'
import TaskCard from './TaskCard'

export default function TaskList({
  tasks,
  loading = false,
  error = '',
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onRetry,
  quickAdd = false,
  onQuickAddClose,
}) {
  const [isAdding, setIsAdding] = useState(quickAdd)
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState('medium')

  async function addTask(event) {
    event.preventDefault()
    const cleanTitle = title.trim()
    if (!cleanTitle) return

    const saved = await onAddTask({ title: cleanTitle, priority })
    if (!saved) return
    setTitle('')
    setPriority('medium')
    setIsAdding(false)
    onQuickAddClose?.()
  }

  function closeForm() {
    setIsAdding(false)
    setTitle('')
    onQuickAddClose?.()
  }

  return (
    <GlassPanel as="section" tier={1} className="planner-task-list" aria-labelledby="planner-tasks-title">
      <header className="planner-panel-heading">
        <div>
          <span className="planner-eyebrow">KEEP IT MOVING</span>
          <h2 id="planner-tasks-title"><ListTodo size={17} aria-hidden="true" /> Tasks</h2>
        </div>
        {!isAdding && (
          <Button
            variant="icon"
            className="planner-task-list__add"
            aria-label="Add task"
            onClick={() => setIsAdding(true)}
          >
            <Plus size={17} aria-hidden="true" />
          </Button>
        )}
      </header>

      {isAdding && (
        <form className="planner-task-form" onSubmit={addTask}>
          <label htmlFor="planner-task-title">What needs doing?</label>
          <input
            autoFocus
            id="planner-task-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Add a task"
            required
          />
          <div className="planner-task-form__footer">
            <label>
              Priority
              <select value={priority} onChange={(event) => setPriority(event.target.value)}>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </label>
            <div className="planner-task-form__actions">
              <Button variant="ghost" onClick={closeForm}>Cancel</Button>
              <Button type="submit">Add task</Button>
            </div>
          </div>
        </form>
      )}

      {error && (
        <div className="planner-task-list__error" role="alert">
          <p>{error}</p>
          {onRetry && <Button variant="ghost" onClick={onRetry}>Retry</Button>}
        </div>
      )}

      {loading ? (
        <div className="planner-task-list__loading" role="status" aria-label="Loading tasks" aria-busy="true">
          <Skeleton height="2.5rem" />
          <Skeleton height="2.5rem" />
        </div>
      ) : tasks.length ? (
        <ul className="planner-task-list__items">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onToggle={onToggleTask}
              onDelete={onDeleteTask}
              disabled={loading}
            />
          ))}
        </ul>
      ) : (
        !isAdding && (
          <EmptyState
            className="planner-empty"
            title="All clear"
            description="Add a task when something comes to mind."
          />
        )
      )}
    </GlassPanel>
  )
}
