import { AlertCircle } from 'lucide-react'
import { cn } from '@/lib/cn'

export default function ErrorState({
  title = 'Something went wrong',
  description,
  action,
  className,
}) {
  return (
    <div className={cn('ui-state ui-state--error', className)} role="alert">
      <AlertCircle className="ui-state__icon" aria-hidden="true" size={20} />
      <h3 className="ui-state__title">{title}</h3>
      {description && <p className="ui-state__description">{description}</p>}
      {action && <div className="ui-state__action">{action}</div>}
    </div>
  )
}
