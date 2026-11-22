import { useEffect, useRef, useState } from 'react'
import { Bell } from 'lucide-react'

export default function NotificationCenter() {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef(null)
  const panelRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined

    function handlePointerDown(event) {
      if (
        !panelRef.current?.contains(event.target) &&
        !triggerRef.current?.contains(event.target)
      ) {
        setOpen(false)
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div className="shell-popover-anchor">
      <button
        ref={triggerRef}
        className="shell-icon-button"
        type="button"
        aria-label="Notifications"
        aria-expanded={open}
        aria-controls="notification-panel"
        onClick={() => setOpen((value) => !value)}
      >
        <Bell size={17} aria-hidden="true" />
      </button>
      {open && (
        <section
          ref={panelRef}
          id="notification-panel"
          className="shell-popover shell-notifications"
          aria-label="Notifications"
        >
          <h2>Notifications</h2>
          <p>You’re all caught up.</p>
        </section>
      )}
    </div>
  )
}
