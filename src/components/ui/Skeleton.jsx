import { cn } from '@/lib/cn'

export default function Skeleton({
  className,
  width = '100%',
  height = '1rem',
  ...props
}) {
  return (
    <span
      className={cn('ui-skeleton', className)}
      aria-hidden="true"
      style={{ width, height, ...props.style }}
    />
  )
}
