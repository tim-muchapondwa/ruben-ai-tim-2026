import { useEffect, useRef } from 'react'
import { Ellipsis, Plug, Settings, Tv } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const links = [
  { label: 'Media', to: '/media', Icon: Tv },
  { label: 'Integrations', to: '/integrations', Icon: Plug },
  { label: 'Settings', to: '/settings', Icon: Settings },
]

export default function MoreSheet({ open, onOpenChange }) {
  const triggerRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onOpenChange(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, onOpenChange])

  return (
    <div className="shell-more">
      {open && (
        <div className="shell-popover shell-more__menu">
          {links.map(({ label, to, Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `shell-more__link${isActive ? ' is-active' : ''}`
              }
              onClick={() => onOpenChange(false)}
            >
              <Icon size={17} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      )}
      <button
        ref={triggerRef}
        className={`shell-dock__link${open ? ' is-active' : ''}`}
        type="button"
        aria-label="More navigation"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => onOpenChange(!open)}
      >
        <Ellipsis size={19} aria-hidden="true" />
        <span>More</span>
      </button>
    </div>
  )
}
