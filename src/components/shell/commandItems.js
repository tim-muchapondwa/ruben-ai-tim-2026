import { ArrowRight, ListTodo, MessageCircle, SunMoon } from 'lucide-react'

export const commands = [
  { label: 'Go to Home', keywords: 'navigate dashboard', to: '/', Icon: ArrowRight },
  { label: 'Go to Chat', keywords: 'navigate conversation', to: '/chat', Icon: ArrowRight },
  { label: 'Go to Planner', keywords: 'navigate schedule', to: '/planner', Icon: ArrowRight },
  { label: 'Go to Feed', keywords: 'navigate updates', to: '/feed', Icon: ArrowRight },
  { label: 'Go to Learn', keywords: 'navigate study', to: '/learn', Icon: ArrowRight },
  { label: 'Go to Media', keywords: 'navigate music video', to: '/media', Icon: ArrowRight },
  {
    label: 'Go to Integrations',
    keywords: 'navigate connections',
    to: '/integrations',
    Icon: ArrowRight,
  },
  { label: 'Go to Settings', keywords: 'navigate preferences', to: '/settings', Icon: ArrowRight },
  { label: 'Go to Onboarding', keywords: 'navigate welcome', to: '/onboarding', Icon: ArrowRight },
  { label: 'Go to Login', keywords: 'navigate sign in', to: '/login', Icon: ArrowRight },
  {
    label: 'Go to Ruben Mode',
    keywords: 'navigate voice focus',
    to: '/ruben-mode',
    Icon: ArrowRight,
  },
  {
    label: 'Add a task',
    keywords: 'create todo planner',
    action: 'add-task',
    Icon: ListTodo,
  },
  {
    label: 'Ask Ruben',
    keywords: 'chat question message',
    action: 'ask-ruben',
    Icon: MessageCircle,
  },
  {
    label: 'Switch theme',
    keywords: 'light dark appearance',
    action: 'theme',
    Icon: SunMoon,
  },
]
