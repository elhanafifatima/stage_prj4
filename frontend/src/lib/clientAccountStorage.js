const PROFILE_KEY = 'optic_client_profile'
const ORDERS_KEY = 'optic_client_orders'
const RECENT_KEY = 'optic_recently_viewed'
const ACTIVITY_KEY = 'optic_client_activity'
const REORDER_KEY = 'optic_client_reorder'

const MAX_RECENT = 12
const MAX_ACTIVITY = 40

function storeGet(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function storeSet(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* private mode, quota, disabled storage */
  }
}

function storeRemove(key) {
  try {
    localStorage.removeItem(key)
  } catch {
    /* ignore */
  }
}

function safeParse(json, fallback) {
  if (json == null || json === '') {
    return fallback
  }
  try {
    const v = JSON.parse(json)
    return v ?? fallback
  } catch {
    return fallback
  }
}

export function loadProfile() {
  const raw = storeGet(PROFILE_KEY)
  return safeParse(raw, null)
}

export function saveProfile(profile) {
  storeSet(PROFILE_KEY, JSON.stringify(profile))
}

export function clearProfile() {
  storeRemove(PROFILE_KEY)
}

export function loadOrders() {
  const raw = storeGet(ORDERS_KEY)
  const list = safeParse(raw, [])
  return Array.isArray(list) ? list : []
}

export function saveOrders(orders) {
  storeSet(ORDERS_KEY, JSON.stringify(orders))
}

export function appendOrder(order) {
  const prev = loadOrders()
  saveOrders([order, ...prev])
}

export function loadRecentViews() {
  const raw = storeGet(RECENT_KEY)
  const list = safeParse(raw, [])
  return Array.isArray(list) ? list : []
}

export function saveRecentViews(items) {
  storeSet(RECENT_KEY, JSON.stringify(items.slice(0, MAX_RECENT)))
}

export function pushRecentView(entry) {
  const { id } = entry
  const prev = loadRecentViews().filter((x) => x.id !== id)
  saveRecentViews([{ ...entry, viewedAt: new Date().toISOString() }, ...prev])
}

export function loadActivity() {
  const raw = storeGet(ACTIVITY_KEY)
  const list = safeParse(raw, [])
  return Array.isArray(list) ? list : []
}

export function saveActivity(items) {
  storeSet(ACTIVITY_KEY, JSON.stringify(items.slice(0, MAX_ACTIVITY)))
}

export function pushActivity(entry) {
  const prev = loadActivity()
  saveActivity([{ ...entry, at: new Date().toISOString() }, ...prev])
}

export function loadReorderPrefs() {
  const raw = storeGet(REORDER_KEY)
  return safeParse(raw, { enabled: false, intervalDays: 60 })
}

export function saveReorderPrefs(prefs) {
  storeSet(REORDER_KEY, JSON.stringify(prefs))
}

export function generateOrderNumber() {
  const n = Math.floor(100000 + Math.random() * 900000)
  return `OP-${n}`
}
