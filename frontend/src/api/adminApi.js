import axios from 'axios'
import {
  clearAdminAuthTokens,
  clearAdminToken,
  getAdminAuthSubject,
  getAdminRefreshToken,
  getAdminToken,
  setAdminRefreshToken,
  setAdminToken,
} from '../lib/authTokens.js'
import { resolveLaravelApiBase } from '../lib/apiBase.js'

const base = resolveLaravelApiBase()

function parseError(error) {
  const data = error?.response?.data
  const status = error?.response?.status
  if (data?.message) {
    return String(data.message)
  }
  if (data?.errors && typeof data.errors === 'object') {
    const first = Object.values(data.errors)[0]
    if (Array.isArray(first) && first[0]) {
      return String(first[0])
    }
  }
  if (status === 403) {
    return 'Access denied — check admin email allow list (ADMIN_EMAILS).'
  }
  if (status === 401) {
    return 'Invalid email or password.'
  }
  if (status === 0 || error?.code === 'ERR_NETWORK') {
    return 'Cannot reach API — start Laravel on http://127.0.0.1:8000'
  }
  return error?.message || 'Request failed'
}

const http = axios.create({
  baseURL: base,
  headers: { Accept: 'application/json' },
})

let refreshPromise = null

async function refreshAdminAccessToken() {
  if (!refreshPromise) {
    refreshPromise = http
      .post('/api/auth/admin/refresh', {
        adminId: getAdminAuthSubject(),
        refreshToken: getAdminRefreshToken(),
      })
      .then((res) => {
        const data = res.data || {}
        if (!data.access_token || !data.refresh_token) {
          throw new Error('Refresh response is invalid')
        }
        setAdminToken(data.access_token)
        setAdminRefreshToken(data.refresh_token)
        return data.access_token
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

http.interceptors.request.use((config) => {
  const t = getAdminToken()
  if (t) {
    config.headers.Authorization = `Bearer ${t}`
  }
  return config
})

http.interceptors.response.use(
  (res) => res,
  async (error) => {
    const status = error?.response?.status
    const original = error?.config
    const canRefresh = Boolean(getAdminRefreshToken() && getAdminAuthSubject())
    if (status === 401 && canRefresh && original && !original._retry && !String(original.url).includes('/api/auth/admin/refresh')) {
      original._retry = true
      try {
        const nextAccess = await refreshAdminAccessToken()
        original.headers.Authorization = `Bearer ${nextAccess}`
        return http(original)
      } catch {
        clearAdminAuthTokens()
      }
    }
    return Promise.reject(error)
  },
)

export async function apiAdminLogin(email, password) {
  const normalizedEmail = String(email || '').trim().toLowerCase()
  try {
    if (import.meta.env.DEV) {
      console.info('[adminAuth] POST /api/auth/admin/login', { email: normalizedEmail, baseURL: base })
    }
    const res = await http.post('/api/auth/admin/login', {
      email: normalizedEmail,
      password,
    })
    if (import.meta.env.DEV) {
      console.info('[adminAuth] login OK', { adminId: res.data?.admin?.id })
    }
    return res.data
  } catch (error) {
    if (import.meta.env.DEV) {
      console.warn('[adminAuth] login failed', {
        status: error?.response?.status,
        data: error?.response?.data,
        message: parseError(error),
      })
    }
    throw new Error(parseError(error))
  }
}

export async function apiAdminMe() {
  try {
    const res = await http.get('/api/auth/admin/me')
    return res.data
  } catch (error) {
    throw new Error(parseError(error))
  }
}

export async function apiAdminLogout() {
  try {
    const res = await http.post('/api/auth/admin/logout')
    return res.data || {}
  } catch (error) {
    clearAdminToken()
    throw new Error(parseError(error))
  }
}

export async function apiWarehouseLayout() {
  try {
    const res = await http.get('/api/admin/warehouse-layout')
    return res.data
  } catch (error) {
    throw new Error(parseError(error))
  }
}

export async function apiCreateProduct(body) {
  try {
    const res = await http.post('/api/admin/products', body)
    return res.data
  } catch (error) {
    throw new Error(parseError(error))
  }
}

export async function apiUpdateProduct(id, body) {
  try {
    const res = await http.patch(`/api/admin/products/${encodeURIComponent(id)}`, body)
    return res.data
  } catch (error) {
    throw new Error(parseError(error))
  }
}

export async function apiDeleteProduct(id) {
  try {
    const res = await http.delete(`/api/admin/products/${encodeURIComponent(id)}`)
    return res.data || {}
  } catch (error) {
    throw new Error(parseError(error))
  }
}

/**
 * @param {{ q?: string, status?: string, page?: number, per_page?: number, sort_by?: string, sort_dir?: 'asc' | 'desc' }} [params]
 * @returns {Promise<{ data: unknown[], meta: { total: number, per_page: number, current_page: number, last_page: number } }>}
 */
export async function apiAdminOrders(params = {}) {
  try {
    const res = await http.get('/api/admin/orders', {
      params: {
        per_page: params.per_page ?? 500,
        page: params.page ?? 1,
        q: params.q,
        status: params.status,
        sort_by: params.sort_by,
        sort_dir: params.sort_dir,
      },
    })
    const body = res.data
    if (body?.data && Array.isArray(body.data)) {
      return {
        data: body.data,
        meta: body.meta || { total: 0, per_page: params.per_page ?? 500, current_page: 1, last_page: 1 },
      }
    }
    return { data: [], meta: { total: 0, per_page: 500, current_page: 1, last_page: 1 } }
  } catch (error) {
    throw new Error(parseError(error))
  }
}

export async function apiAdminOrderStats() {
  try {
    const res = await http.get('/api/admin/orders/stats')
    return res.data
  } catch (error) {
    throw new Error(parseError(error))
  }
}

export async function apiAdminOrderDetail(id) {
  try {
    const res = await http.get(`/api/admin/orders/${encodeURIComponent(id)}`)
    return res.data
  } catch (error) {
    throw new Error(parseError(error))
  }
}

export async function apiAdminUpdateOrder(id, body) {
  try {
    const res = await http.put(`/api/admin/orders/${encodeURIComponent(id)}`, body)
    return res.data
  } catch (error) {
    throw new Error(parseError(error))
  }
}

export async function apiAdminDeleteOrder(id) {
  try {
    const res = await http.delete(`/api/admin/orders/${encodeURIComponent(id)}`)
    return res.data || {}
  } catch (error) {
    throw new Error(parseError(error))
  }
}

/** Returns a Blob (HTML invoice — print to PDF from the browser). */
export async function apiAdminOrderInvoiceBlob(id) {
  try {
    const res = await http.get(`/api/admin/orders/${encodeURIComponent(id)}/invoice`, { responseType: 'blob' })
    return res.data
  } catch (error) {
    throw new Error(parseError(error))
  }
}

export async function apiAdminClients(params = {}) {
  try {
    const res = await http.get('/api/admin/clients', {
      params: {
        q: params.q,
        page: params.page ?? 1,
        per_page: params.per_page ?? 50,
      },
    })
    if (Array.isArray(res.data)) {
      return {
        data: res.data,
        meta: { total: res.data.length, per_page: res.data.length || 1, current_page: 1, last_page: 1 },
      }
    }
    return {
      data: Array.isArray(res.data?.data) ? res.data.data : [],
      meta: res.data?.meta || { total: 0, per_page: 50, current_page: 1, last_page: 1 },
    }
  } catch (error) {
    throw new Error(parseError(error))
  }
}

export async function apiAdminServiceRequests(params = {}) {
  try {
    const res = await http.get('/api/admin/service-requests', {
      params: {
        q: params.q,
        status: params.status,
        page: params.page ?? 1,
        per_page: params.per_page ?? 20,
      },
    })
    return {
      data: Array.isArray(res.data?.data) ? res.data.data : [],
      meta: res.data?.meta || { total: 0, per_page: 20, current_page: 1, last_page: 1 },
    }
  } catch (error) {
    throw new Error(parseError(error))
  }
}

export async function apiAdminUpdateServiceRequest(id, body) {
  try {
    const res = await http.patch(`/api/admin/service-requests/${encodeURIComponent(id)}`, body)
    return res.data
  } catch (error) {
    throw new Error(parseError(error))
  }
}

export async function apiAdminDeleteServiceRequest(id) {
  try {
    const res = await http.delete(`/api/admin/service-requests/${encodeURIComponent(id)}`)
    return res.data || {}
  } catch (error) {
    throw new Error(parseError(error))
  }
}

export { setAdminToken, getAdminToken, clearAdminToken }
