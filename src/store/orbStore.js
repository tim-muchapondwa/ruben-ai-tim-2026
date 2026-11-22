import { create } from 'zustand'
import { orbStates } from '@/components/orb/orbStates'

export const useOrbStore = create((set, get) => ({
  state: 'idle',
  previousState: 'idle',
  toolName: '',
  setState: (state) => {
    if (!Object.hasOwn(orbStates, state)) {
      throw new RangeError(`Unknown orb state: ${state}.`)
    }

    set(({ state: currentState }) => ({
      state,
      previousState: state === 'muted' ? currentState : state,
      toolName: '',
    }))
  },
  toggleMuted: () => {
    const { state, previousState } = get()
    if (state === 'muted') {
      set({ state: previousState === 'muted' ? 'idle' : previousState })
      return
    }

    set({ state: 'muted', previousState: state, toolName: '' })
  },
  setToolName: (toolName) => set({ toolName: toolName?.trim() ?? '' }),
  reset: () => set({ state: 'idle', previousState: 'idle', toolName: '' }),
}))
