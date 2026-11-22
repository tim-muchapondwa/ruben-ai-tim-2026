import { useState } from 'react'
import {
  BookOpen,
  CalendarDays,
  Home,
  MessageCircle,
  Rss,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import GlassPanel from '@/components/ui/GlassPanel'
import MoreSheet from './MoreSheet'

const primaryLinks = [
  { label: 'Home', to: '/', Icon: Home, end: true },
  { label: 'Chat', to: '/chat', Icon: MessageCircle },
  { label: 'Planner', to: '/planner', Icon: CalendarDays },
  { label: 'Feed', to: '/feed', Icon: Rss },
  { label: 'Learn', to: '/learn', Icon: BookOpen },
]

export default function Dock() {
  const [moreOpen, setMoreOpen] = useState(false)

  return (
    <GlassPanel as="nav" tier={2} className="shell-dock" aria-label="Main navigation">
      {primaryLinks.map(({ label, to, Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `shell-dock__link${isActive ? ' is-active' : ''}`
          }
          aria-label={label}
          title={label}
        >
          <Icon size={19} aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
      <MoreSheet open={moreOpen} onOpenChange={setMoreOpen} />
    </GlassPanel>
  )
}
