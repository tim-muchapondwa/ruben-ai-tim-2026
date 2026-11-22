import { useMemo, useSyncExternalStore } from 'react'
import { signInWithGoogle as googleSignIn, signOutUser } from '@/services/auth'
import { AuthContext } from './authContext'
import { getAuthState, subscribeAuthState } from '@/services/authState'

export function AppProviders({ children }) {
  const { user, loading, error } = useSyncExternalStore(
    subscribeAuthState,
    getAuthState,
    getAuthState,
  )

  const value = useMemo(() => ({
    user,
    loading,
    error,
    signInWithGoogle: googleSignIn,
    signOutUser,
  }), [user, loading, error])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
