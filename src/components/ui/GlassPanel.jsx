import { forwardRef } from 'react'
import { cn } from '@/lib/cn'

const tierClasses = {
  0: 'ui-panel--tier-0',
  1: 'ui-panel--tier-1',
  2: 'ui-panel--tier-2',
}

const GlassPanel = forwardRef(function GlassPanel(
  {
    as: Element = 'div',
    tier = 0,
    className,
    children,
    ...props
  },
  ref,
) {
  if (!Object.hasOwn(tierClasses, tier)) {
    throw new RangeError(`GlassPanel tier must be 0, 1, or 2; received ${tier}.`)
  }

  return (
    <Element
      ref={ref}
      className={cn('ui-panel', tierClasses[tier], className)}
      {...props}
    >
      {children}
    </Element>
  )
})

export default GlassPanel
