import { create } from 'zustand'

export const useUIStore = create((set) => ({
  commandOpen: false,
  setCommandOpen: (commandOpen) => set({ commandOpen }),
  toggleCommand: () => set(({ commandOpen }) => ({ commandOpen: !commandOpen })),
}))
