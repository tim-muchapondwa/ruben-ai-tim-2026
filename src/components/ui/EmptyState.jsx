import { cn } from '@/lib/cn'

export default function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}) {
  return (
    <div className={cn('ui-state', className)}>
      {icon && <div className="ui-state__icon" aria-hidden="true">{icon}</div>}
      <h3 className="ui-state__title">{title}</h3>
      {description && <p className="ui-state__description">{description}</p>}
      {action && <div className="ui-state__action">{action}</div>}
    </div>
  )
}
