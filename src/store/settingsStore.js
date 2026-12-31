import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { defaultRoutineSettings } from '@/lib/routineSettings'

export const useSettingsStore = create(
  persist(
    (set) => ({
      theme: 'dark',
      ...defaultRoutineSettings,
      responseStyle: 'calm',
      startPage: 'home',
      toggleTheme: () =>
        set(({ theme }) => ({ theme: theme === 'dark' ? 'light' : 'dark' })),
      setSetting: (key, value) => set({ [key]: value }),
    }),
    {
      name: 'ruben-settings',
      storage: createJSONStorage(() => localStorage),
      partialize: ({
        theme,
        morningBriefing,
        eveningReview,
        notifications,
        morningTime,
        eveningTime,
        timeZone,
        responseStyle,
        startPage,
      }) => ({
        theme,
        morningBriefing,
        eveningReview,
        notifications,
        morningTime,
        eveningTime,
        timeZone,
        responseStyle,
        startPage,
      }),
    },
  ),
)
