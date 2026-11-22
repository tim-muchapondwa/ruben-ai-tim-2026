import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export const useSettingsStore = create(
  persist(
    (set) => ({
      theme: 'dark',
      morningBriefing: true,
      eveningReview: true,
      notifications: false,
      responseStyle: 'calm',
      startPage: 'home',
      toggleTheme: () =>
        set(({ theme }) => ({ theme: theme === 'dark' ? 'light' : 'dark' })),
      setSetting: (key, value) => set({ [key]: value }),
    }),
    {
      name: 'ruben-settings',
      storage: createJSONStorage(() => localStorage),
      partialize: ({ theme, morningBriefing, eveningReview, notifications, responseStyle, startPage }) => ({
        theme,
        morningBriefing,
        eveningReview,
        notifications,
        responseStyle,
        startPage,
      }),
    },
  ),
)
