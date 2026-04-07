import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  apiGetClient,
  apiGetClientOrders,
  apiClientLogout,
  apiLoginClient,
  apiPatchClient,
  apiPostClientOrder,
  apiRegisterClient,
} from '../api/clientApi.js'
import {
  clearClientAuthTokens,
  setClientAuthSubject,
  setClientRefreshToken,
  setClientToken,
} from '../lib/authTokens.js'
import {
  clearProfile,
  loadActivity,
  loadOrders,
  loadProfile,
  loadRecentViews,
  loadReorderPrefs,
  pushActivity,
  pushRecentView,
  saveActivity,
  saveOrders,
  saveProfile,
  saveRecentViews,
  saveReorderPrefs,
} from '../lib/clientAccountStorage.js'

const ClientAccountContext = createContext(null)

function firstName(displayName) {
  if (!displayName || !String(displayName).trim()) {
    return 'there'
  }
  return String(displayName).trim().split(/\s+/)[0]
}

function profileFromApi(row) {
  if (!row) {
    return null
  }
  return {
    id: row.id,
    displayName: row.displayName,
    email: row.email,
    tier: row.tier ?? 'Professional',
    createdAt: row.createdAt,
    lastLoginAt: row.lastLoginAt,
  }
}

function mapOrderFromApi(o) {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    placedAt: o.placedAt,
    status: o.status,
    total: o.total,
    subtotal: o.subtotal,
    shipping: o.shipping,
    tax: o.tax,
    lines: o.lines ?? [],
    shipTo: o.shipTo ?? {},
  }
}

export function ClientAccountProvider({ children }) {
  const [profile, setProfile] = useState(() => loadProfile())
  const [orders, setOrders] = useState(() => loadOrders())
  const [recentViews, setRecentViews] = useState(() => loadRecentViews())
  const [activities, setActivities] = useState(() => loadActivity())
  const [reorderPrefs, setReorderPrefs] = useState(() => loadReorderPrefs())

  useEffect(() => {
    const p = loadProfile()
    if (!p?.id) {
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        const [clientRow, orderRows] = await Promise.all([
          apiGetClient(p.id),
          apiGetClientOrders(p.id),
        ])
        if (cancelled) {
          return
        }
        setProfile(profileFromApi(clientRow))
        setOrders(Array.isArray(orderRows) ? orderRows.map(mapOrderFromApi) : [])
        setRecentViews(clientRow.recentViews ?? loadRecentViews())
        setActivities(clientRow.activities ?? loadActivity())
        setReorderPrefs(clientRow.reorderPrefs ?? loadReorderPrefs())
      } catch {
        /* keep local cache */
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (profile) {
      saveProfile(profile)
    }
  }, [profile])

  useEffect(() => {
    saveOrders(orders)
  }, [orders])

  useEffect(() => {
    saveRecentViews(recentViews)
  }, [recentViews])

  useEffect(() => {
    saveActivity(activities)
  }, [activities])

  useEffect(() => {
    saveReorderPrefs(reorderPrefs)
  }, [reorderPrefs])

  useEffect(() => {
    if (!profile?.id) {
      return
    }
    const t = setTimeout(() => {
      apiPatchClient(profile.id, {
        displayName: profile.displayName,
        tier: profile.tier,
        recentViews,
        activities,
        reorderPrefs,
      }).catch(() => {})
    }, 550)
    return () => clearTimeout(t)
  }, [profile?.id, profile?.displayName, profile?.tier, recentViews, activities, reorderPrefs])

  const isLoggedIn = Boolean(profile?.email)

  const registerAccount = useCallback(async (fullName, email, password) => {
    const row = await apiRegisterClient({
      displayName: fullName.trim(),
      email: email.trim().toLowerCase(),
      password,
    })
    const next = profileFromApi(row)
    setClientToken(row.access_token || row.token)
    setClientRefreshToken(row.refresh_token || null)
    setClientAuthSubject(row.id || null)
    setProfile(next)
    setOrders([])
    setRecentViews(row.recentViews ?? [])
    setActivities(row.activities ?? [])
    setReorderPrefs(row.reorderPrefs ?? { enabled: false, intervalDays: 60 })
    pushActivity({
      type: 'account',
      message: `Account created for ${next.email}`,
    })
    setActivities(loadActivity())
  }, [])

  const loginAccount = useCallback(async (email, password) => {
    const row = await apiLoginClient({
      email: email.trim().toLowerCase(),
      password,
    })
    setClientToken(row.access_token || row.token)
    setClientRefreshToken(row.refresh_token || null)
    setClientAuthSubject(row.id || null)
    const orderRows = await apiGetClientOrders(row.id)
    setProfile(profileFromApi(row))
    setOrders(Array.isArray(orderRows) ? orderRows.map(mapOrderFromApi) : [])
    setRecentViews(row.recentViews ?? [])
    setActivities(row.activities ?? [])
    setReorderPrefs(row.reorderPrefs ?? { enabled: false, intervalDays: 60 })
    pushActivity({ type: 'login', message: 'Signed in' })
    setActivities(loadActivity())
  }, [])

  const logoutAccount = useCallback(async () => {
    try {
      await apiClientLogout()
    } catch {
      /* always clear local auth */
    } finally {
      clearClientAuthTokens()
      clearProfile()
      setProfile(null)
    }
  }, [])

  const updateProfile = useCallback((patch) => {
    setProfile((p) => {
      if (!p) {
        return p
      }
      return { ...p, ...patch }
    })
  }, [])

  const recordProductView = useCallback((product) => {
    if (!product?.id) {
      return
    }
    pushRecentView({
      id: product.id,
      sku: product.sku ?? '',
      name: product.name ?? 'Product',
      image_url: product.image_url ?? product.image ?? '',
      price: Number(product.price) || 0,
    })
    setRecentViews(loadRecentViews())
  }, [])

  const addOrderFromCheckout = useCallback(
    async (payload) => {
      const body = {
        total: payload.total,
        subtotal: payload.subtotal,
        shipping: payload.shipping,
        tax: payload.tax,
        lines: payload.lines,
        shipTo: {
          fullName: payload.shipTo.fullName,
          email: payload.shipTo.email,
          company: payload.shipTo.company ?? '',
          street: payload.shipTo.street,
          city: payload.shipTo.city,
          zip: payload.shipTo.zip,
          country: payload.shipTo.country,
        },
      }

      if (!profile?.id) {
        throw new Error('Please sign in before placing an order.')
      }

      const apiOrder = await apiPostClientOrder(profile.id, body)
      const order = mapOrderFromApi(apiOrder)

      setOrders((prev) => [order, ...prev])
      pushActivity({
        type: 'order',
        message: `Order ${order.orderNumber} placed — ${payload.lines?.length ?? 0} line(s)`,
      })
      setActivities(loadActivity())
      return order
    },
    [profile?.id],
  )

  const setReorder = useCallback((prefs) => {
    setReorderPrefs((p) => ({ ...p, ...prefs }))
  }, [])

  const value = useMemo(
    () => ({
      profile,
      orders,
      recentViews,
      activities,
      reorderPrefs,
      isLoggedIn,
      firstName: firstName(profile?.displayName),
      registerAccount,
      loginAccount,
      logoutAccount,
      updateProfile,
      recordProductView,
      addOrderFromCheckout,
      setReorder,
    }),
    [
      profile,
      orders,
      recentViews,
      activities,
      reorderPrefs,
      isLoggedIn,
      registerAccount,
      loginAccount,
      logoutAccount,
      updateProfile,
      recordProductView,
      addOrderFromCheckout,
      setReorder,
    ],
  )

  return <ClientAccountContext.Provider value={value}>{children}</ClientAccountContext.Provider>
}

export function useClientAccount() {
  const ctx = useContext(ClientAccountContext)
  if (!ctx) {
    throw new Error('useClientAccount must be used within ClientAccountProvider')
  }
  return ctx
}
