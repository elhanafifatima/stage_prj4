import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { apiAdminLogin, apiAdminLogout, apiAdminMe, getAdminToken } from '../api/adminApi.js'
import { clearAdminAuthTokens, setAdminAuthSubject, setAdminRefreshToken, setAdminToken } from '../lib/authTokens.js'

const AdminAuthContext = createContext(null)

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(null)
  const [ready, setReady] = useState(false)

  const refreshAdmin = useCallback(async () => {
    const t = getAdminToken()
    if (!t) {
      setAdmin(null)
      return
    }
    try {
      const me = await apiAdminMe()
      setAdmin(me)
    } catch {
      clearAdminAuthTokens()
      setAdmin(null)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      await refreshAdmin()
      if (!cancelled) {
        setReady(true)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [refreshAdmin])

  const login = useCallback(async (email, password) => {
    const data = await apiAdminLogin(email, password)
    setAdminToken(data.access_token || data.token)
    setAdminRefreshToken(data.refresh_token || null)
    setAdminAuthSubject(data?.admin?.id || null)
    setAdmin(data.admin)
    return data
  }, [])

  const logout = useCallback(async () => {
    try {
      await apiAdminLogout()
    } catch {
      /* still clear locally */
    } finally {
      clearAdminAuthTokens()
      setAdmin(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      admin,
      ready,
      isAdmin: Boolean(admin),
      login,
      logout,
      refreshAdmin,
    }),
    [admin, ready, login, logout, refreshAdmin],
  )

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext)
  if (!ctx) {
    throw new Error('useAdminAuth must be used within AdminAuthProvider')
  }
  return ctx
}
