export const orbStates = {
  idle: {
    label: 'Ready',
    description: 'Ruben is ready',
    motion: 'idle',
  },
  listening: {
    label: 'Listening',
    description: 'Ruben is listening',
    motion: 'listening',
  },
  thinking: {
    label: 'Thinking',
    description: 'Ruben is thinking',
    motion: 'thinking',
  },
  speaking: {
    label: 'Speaking',
    description: 'Ruben is speaking',
    motion: 'speaking',
  },
  muted: {
    label: 'Muted',
    description: 'Ruben is muted',
    motion: 'muted',
  },
  error: {
    label: 'Error',
    description: 'Ruben needs attention',
    motion: 'error',
  },
}

export const orbStateNames = Object.keys(orbStates)
