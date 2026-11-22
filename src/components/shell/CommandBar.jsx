import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import GlassPanel from '@/components/ui/GlassPanel'
import { useSettingsStore } from '@/store/settingsStore'
import { useUIStore } from '@/store/uiStore'
import { commands } from './commandItems'

export default function CommandBar() {
  const [query, setQuery] = useState('')
  const inputRef = useRef(null)
  const dialogRef = useRef(null)
  const returnFocusRef = useRef(null)
  const closingRef = useRef(false)
  const open = useUIStore((state) => state.commandOpen)
  const setOpen = useUIStore((state) => state.setCommandOpen)
  const toggleTheme = useSettingsStore((state) => state.toggleTheme)
  const navigate = useNavigate()

  const results = useMemo(() => {
    const search = query.trim().toLowerCase()
    if (!search) return commands

    return commands.filter((command) =>
      `${command.label} ${command.keywords}`.toLowerCase().includes(search),
    )
  }, [query])

  useEffect(() => {
    if (!open) return undefined

    closingRef.current = false
    returnFocusRef.current = document.activeElement
    const focusFrame = window.requestAnimationFrame(() => inputRef.current?.focus())

    function getFocusableElements() {
      return dialogRef.current?.querySelectorAll(
        'input:not([disabled]), button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      )
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        closingRef.current = true
        setOpen(false)
        setQuery('')
        returnFocusRef.current?.focus?.()
        return
      }

      if (event.key !== 'Tab') return

      const focusable = getFocusableElements()
      if (!focusable?.length) {
        event.preventDefault()
        inputRef.current?.focus()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    function keepFocusInside(event) {
      if (!closingRef.current && !dialogRef.current?.contains(event.target)) {
        inputRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('focusin', keepFocusInside)
    return () => {
      window.cancelAnimationFrame(focusFrame)
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('focusin', keepFocusInside)
    }
  }, [open, setOpen])

  function close() {
    closingRef.current = true
    setOpen(false)
    setQuery('')
    returnFocusRef.current?.focus?.()
  }

  function runCommand(command) {
    if (command.action === 'theme') {
      toggleTheme()
    } else if (command.action === 'add-task') {
      navigate('/planner?quickAdd=1')
    } else if (command.action === 'ask-ruben') {
      navigate('/chat?ask=1')
    } else {
      navigate(command.to)
    }
    close()
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="shell-command-scrim"
          role="presentation"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close()
          }}
        >
          <GlassPanel
            as={motion.section}
            tier={2}
            className="shell-command"
            role="dialog"
            aria-modal="true"
            aria-labelledby="command-title"
            ref={dialogRef}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
            onKeyDown={(event) => {
              if (event.target !== inputRef.current) return
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                dialogRef.current?.querySelector('.shell-command__result')?.focus()
              } else if (event.key === 'Enter' && results[0]) {
                event.preventDefault()
                runCommand(results[0])
              }
            }}
          >
            <h2 id="command-title" className="sr-only">Command bar</h2>
            <label className="shell-command__search">
              <Search size={18} aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search or run a command…"
                aria-label="Search commands"
                aria-controls="command-results"
              />
              <kbd>ESC</kbd>
            </label>
            <div
              id="command-results"
              className="shell-command__results"
              aria-label="Command results"
            >
              {results.map((command) => {
                const { Icon } = command
                return (
                  <button
                    key={command.label}
                    className="shell-command__result"
                    type="button"
                    onClick={() => runCommand(command)}
                  >
                    <Icon size={17} aria-hidden="true" />
                    <span>{command.label}</span>
                    <kbd>↵</kbd>
                  </button>
                )
              })}
              {results.length === 0 && (
                <p className="shell-command__empty">No matching commands.</p>
              )}
            </div>
          </GlassPanel>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
