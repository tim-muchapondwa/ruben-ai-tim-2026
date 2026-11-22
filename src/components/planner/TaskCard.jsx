import { Check, Trash2 } from 'lucide-react'

export default function TaskCard({ task, onToggle, onDelete, disabled = false }) {
  return (
    <li className={`planner-task${task.completed ? ' is-complete' : ''}`}>
      <button
        className="planner-task__check"
        type="button"
        disabled={disabled}
        aria-label={`${task.completed ? 'Mark incomplete' : 'Complete'}: ${task.title}`}
        aria-pressed={task.completed}
        onClick={() => onToggle(task)}
      >
        {task.completed && <Check size={13} aria-hidden="true" />}
      </button>
      <span className="planner-task__title">{task.title}</span>
      <span className={`planner-task__priority planner-task__priority--${task.priority}`}>
        {task.priority}
      </span>
      {onDelete && (
        <button
          className="planner-task__delete"
          type="button"
          disabled={disabled}
          aria-label={`Delete task: ${task.title}`}
          onClick={() => onDelete(task.id)}
        >
          <Trash2 size={14} aria-hidden="true" />
        </button>
      )}
    </li>
  )
}
