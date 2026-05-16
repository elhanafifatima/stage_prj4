import axios from 'axios'
import {
  clearClientAuthTokens,
  getClientAuthSubject,
  getClientRefreshToken,
  getClientToken,
  setClientRefreshToken,
  setClientToken,
} from '../lib/authTokens.js'
import { resolveLaravelApiBase } from '../lib/apiBase.js'

const base = resolveLaravelApiBase()

const clientHttp = axios.create({
  baseURL: base,
  headers: { Accept: 'application/json' },
})

let refreshPromise = null

function parseAxiosError(error) {
  const data = error?.response?.data
  if (typeof data === 'string' && data.trim() !== '') {
    return data.trim()
  }
  if (data?.errors && typeof data.errors === 'object') {
    const first = Object.values(data.errors)[0]
    if (Array.isArray(first) && first[0]) {
      return String(first[0])
    }
  }
  return data?.message || data?.error || error?.message || 'Request failed'
}

async function refreshClientAccessToken() {
  if (!refreshPromise) {
    refreshPromise = clientHttp
      .post('/api/clients/refresh', {
        clientId: getClientAuthSubject(),
        refreshToken: getClientRefreshToken(),
      })
      .then((res) => {
        const data = res.data || {}
        if (!data.access_token || !data.refresh_token) {
          throw new Error('Refresh response is invalid')
        }
        setClientToken(data.access_token)
        setClientRefreshToken(data.refresh_token)
        return data.access_token
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

clientHttp.interceptors.request.use((config) => {
  const token = getClientToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

clientHttp.interceptors.response.use(
  (res) => res,
  async (error) => {
    const status = error?.response?.status
    const original = error?.config
    const canRefresh = Boolean(getClientRefreshToken() && getClientAuthSubject())
    if (status === 401 && canRefresh && original && !original._retry && !String(original.url).includes('/api/clients/refresh')) {
      original._retry = true
      try {
        const nextAccess = await refreshClientAccessToken()
        original.headers.Authorization = `Bearer ${nextAccess}`
        return clientHttp(original)
      } catch {
        clearClientAuthTokens()
      }
    }
    return Promise.reject(error)
  },
)

export async function apiRegisterClient(body) {
  try {
    const res = await clientHttp.post('/api/clients', body)
    return res.data
  } catch (error) {
    throw new Error(parseAxiosError(error))
  }
}

export async function apiLoginClient(body) {
  try {
    const res = await clientHttp.post('/api/clients/session', body)
    return res.data
  } catch (error) {
    throw new Error(parseAxiosError(error))
  }
}

export async function apiClientLogout() {
  try {
    const res = await clientHttp.post('/api/clients/logout')
    return res.data || {}
  } catch (error) {
    throw new Error(parseAxiosError(error))
  }
}

export async function apiGetClient(id) {
  try {
    const res = await clientHttp.get(`/api/clients/${encodeURIComponent(id)}`)
    return res.data
  } catch (error) {
    throw new Error(parseAxiosError(error))
  }
}

export async function apiPatchClient(id, body) {
  try {
    const res = await clientHttp.patch(`/api/clients/${encodeURIComponent(id)}`, body)
    return res.data
  } catch (error) {
    throw new Error(parseAxiosError(error))
  }
}

export async function apiGetClientOrders(clientId) {
  try {
    const res = await clientHttp.get(`/api/clients/${encodeURIComponent(clientId)}/orders`)
    return res.data
  } catch (error) {
    throw new Error(parseAxiosError(error))
  }
}

export async function apiPostClientOrder(clientId, body) {
  try {
    const res = await clientHttp.post(`/api/clients/${encodeURIComponent(clientId)}/orders`, body)
    return res.data
  } catch (error) {
    throw new Error(parseAxiosError(error))
  }
}

export async function apiGetCart({ clientId, guestKey }) {
  try {
    const res = await clientHttp.get('/api/carts', {
      params: {
        client_id: clientId || undefined,
        guest_key: guestKey || undefined,
      },
    })
    return res.data
  } catch (error) {
    throw new Error(parseAxiosError(error))
  }
}

export async function apiPutCart(body) {
  try {
    const res = await clientHttp.put('/api/carts', body)
    return res.data
  } catch (error) {
    throw new Error(parseAxiosError(error))
  }
}

export async function apiRequestPasswordResetCode(email) {
  try {
    const res = await clientHttp.post('/api/auth/password/request-code', { email })
    return res.data || {}
  } catch (error) {
    throw new Error(parseAxiosError(error))
  }
}

export async function apiVerifyPasswordResetCode(email, code) {
  try {
    const res = await clientHttp.post('/api/auth/password/verify-code', { email, code })
    return res.data || {}
  } catch (error) {
    throw new Error(parseAxiosError(error))
  }
}

export async function apiResetPassword(email, code, password) {
  try {
    const res = await clientHttp.post('/api/auth/password/reset', { email, code, password })
    return res.data || {}
  } catch (error) {
    throw new Error(parseAxiosError(error))
  }
}

export async function apiCreateServiceRequest(body) {
  try {
    const res = await clientHttp.post('/api/service-requests', body)
    return res.data
  } catch (error) {
    throw new Error(parseAxiosError(error))
  }
}

export async function apiGetClientServiceRequests(clientId) {
  try {
    const res = await clientHttp.get(`/api/clients/${encodeURIComponent(clientId)}/service-requests`)
    const raw = res.data?.data
    return Array.isArray(raw) ? raw : []
  } catch (error) {
    throw new Error(parseAxiosError(error))
  }
}
