import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, tokenStore } from '../api/client'

const AuthContext = createContext(null)
const USER_KEY = 'ticketly.user'

/** Read the JWT payload (no verification - the server does that). */
function decodeClaims(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(payload))
  } catch {
    return null
  }
}

const isExpired = (claims) => !claims || (claims.exp && claims.exp * 1000 <= Date.now())

function restoreSession() {
  const token = tokenStore.get()
  const claims = token && decodeClaims(token)
  let user = null
  try {
    user = JSON.parse(localStorage.getItem(USER_KEY) || 'null')
  } catch {
    user = null
  }
  if (!token || !user || isExpired(claims)) {
    tokenStore.clear()
    localStorage.removeItem(USER_KEY)
    return null
  }
  // The role shown in the UI comes from the token, the same claim the API trusts.
  return { ...user, role: claims.role }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(restoreSession)

  const startSession = useCallback(({ access_token: token, user: profile }) => {
    tokenStore.set(token)
    localStorage.setItem(USER_KEY, JSON.stringify(profile))
    setUser({ ...profile, role: decodeClaims(token)?.role ?? profile.role })
  }, [])

  const logout = useCallback(() => {
    tokenStore.clear()
    localStorage.removeItem(USER_KEY)
    setUser(null)
  }, [])

  useEffect(() => {
    window.addEventListener('auth:expired', logout)
    return () => window.removeEventListener('auth:expired', logout)
  }, [logout])

  const value = useMemo(
    () => ({
      user,
      isAdmin: user?.role === 'admin',
      login: async (credentials) => startSession(await api.login(credentials)),
      register: async (details) => startSession(await api.register(details)),
      logout,
    }),
    [user, startSession, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
