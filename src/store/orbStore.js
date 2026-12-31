import { create } from 'zustand'
import { orbStates } from '@/components/orb/orbStates'

export const useOrbStore = create((set, get) => ({
  state: 'idle',
  toolName: '',
  audioLevel: 0,
  setState: (state) => {
    if (!Object.hasOwn(orbStates, state)) {
      throw new RangeError(`Unknown orb state: ${state}.`)
    }

    set({ state, toolName: '', audioLevel: 0 })
  },
  toggleMuted: () => {
    const { state } = get()
    if (state === 'muted') {
      set({ state: 'idle', toolName: '', audioLevel: 0 })
      return
    }

    set({ state: 'muted', toolName: '', audioLevel: 0 })
  },
  setToolName: (toolName) => set({ toolName: toolName?.trim() ?? '' }),
  setAudioLevel: (audioLevel) => set({ audioLevel: Math.max(0, Math.min(1, audioLevel)) }),
  reset: () => set({ state: 'idle', toolName: '', audioLevel: 0 }),
}))
