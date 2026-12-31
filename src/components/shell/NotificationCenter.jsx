import { useEffect, useRef, useState } from 'react'
import { Bell, Check } from 'lucide-react'
import { useNotifications } from '@/hooks/useNotifications'
import { markNotificationRead } from '@/services/notifications'

function formatCreatedAt(value) {
  const date = value?.toDate?.()
  return date ? {
    dateTime: date.toISOString(),
    label: new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date),
  } : null
}

export default function NotificationCenter() {
  const [open, setOpen] = useState(false)
  const [actionError, setActionError] = useState('')
  const triggerRef = useRef(null)
  const panelRef = useRef(null)
  const { notifications, loading, error } = useNotifications()
  const unreadCount = notifications.filter((notification) => !notification.readAt).length

  async function markRead(notificationId) {
    setActionError('')
    try {
      await markNotificationRead(notificationId)
    } catch (markError) {
      setActionError(markError.message || 'This notification could not be marked as read.')
    }
  }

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
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        aria-expanded={open}
        aria-controls="notification-panel"
        onClick={() => setOpen((value) => !value)}
      >
        <Bell size={17} aria-hidden="true" />
        {unreadCount > 0 && <span className="shell-notification-count">{unreadCount}</span>}
      </button>
      {open && (
        <section
          ref={panelRef}
          id="notification-panel"
          className="shell-popover shell-notifications"
          aria-label="Notifications"
        >
          <h2>Notifications</h2>
          {error && <p className="shell-notifications__error" role="alert">{error}</p>}
          {actionError && <p className="shell-notifications__error" role="alert">{actionError}</p>}
          {loading && <p role="status">Loading notifications…</p>}
          {!loading && !error && notifications.length === 0 && <p>You’re all caught up.</p>}
          <ul className="shell-notifications__list">
            {notifications.map((notification) => {
              const createdAt = formatCreatedAt(notification.createdAt)
              return (
                <li
                  className={`shell-notifications__item${notification.readAt ? '' : ' is-unread'}`}
                  key={notification.id}
                >
                  <div>
                    <h3>{notification.title}</h3>
                    <p>{notification.body}</p>
                    {createdAt && <time dateTime={createdAt.dateTime}>{createdAt.label}</time>}
                  </div>
                  {!notification.readAt && (
                    <button
                      className="shell-notifications__read"
                      type="button"
                      aria-label={`Mark ${notification.title} as read`}
                      onClick={() => markRead(notification.id)}
                    >
                      <Check size={15} aria-hidden="true" />
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
