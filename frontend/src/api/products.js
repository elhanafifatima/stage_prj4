import { getAdminToken } from '../lib/authTokens.js'

function resolveApiBase() {
  const envBase = import.meta.env.VITE_API_URL
  if (envBase && String(envBase).trim() !== '') {
    return String(envBase).trim()
  }
  // Force direct Laravel API base in dev to avoid Vite HTML fallback on /api/*
  // when proxy is misconfigured or bypassed.
  return 'http://127.0.0.1:8000'
}

const base = resolveApiBase()
const directBackendBase = import.meta.env.VITE_API_URL_FALLBACK || 'http://127.0.0.1:8000'
const backendCandidates = Array.from(
  new Set([
    '',
    base,
    directBackendBase,
    'http://localhost:8000',
  ]),
).filter((x) => typeof x === 'string')

async function safeParseJsonResponse(res, contextLabel) {
  const raw = await res.text()
  try {
    return JSON.parse(raw)
  } catch {
    const preview = String(raw || '').slice(0, 120).replace(/\s+/g, ' ')
    throw new Error(`${contextLabel} returned non-JSON response: ${preview || 'empty response'}`)
  }
}

function toCleanQueryString(params = {}) {
  const pairs = []
  for (const [key, value] of Object.entries(params || {})) {
    if (value === undefined || value === null || value === '') continue
    if (typeof value === 'boolean') {
      pairs.push([key, value ? '1' : '0'])
      continue
    }
    pairs.push([key, String(value)])
  }
  return new URLSearchParams(pairs).toString()
}

async function fetchWithHtmlFallback(url, contextLabel) {
  let lastError = null
  const attempts = []
  let parsed = null
  try {
    parsed = new URL(url, window.location.origin)
  } catch {
    parsed = null
  }

  for (const candidate of backendCandidates) {
    let candidateUrl = url
    if (parsed) candidateUrl = `${candidate}${parsed.pathname}${parsed.search}`

    try {
      const res = await fetch(candidateUrl, {
        headers: {
          Accept: 'application/json',
        },
      })
      const contentType = String(res.headers.get('content-type') || '').toLowerCase()
      if (contentType.includes('text/html')) {
        // Vite/dev HTML, continue trying next candidate.
        attempts.push(`${candidateUrl} -> html:${res.status}`)
        lastError = new Error(`${contextLabel} returned HTML from ${candidateUrl}`)
        continue
      }
      attempts.push(`${candidateUrl} -> ${res.status}`)
      return { res, source: candidateUrl }
    } catch (e) {
      attempts.push(`${candidateUrl} -> network_error`)
      lastError = e
      continue
    }
  }

  const detail = attempts.length ? ` Tried: ${attempts.join(' | ')}` : ''
  if (lastError?.message) {
    throw new Error(`${contextLabel} failed.${detail} Root: ${lastError.message}`)
  }
  throw new Error(`${contextLabel} failed.${detail}`)
}

export async function fetchProducts(params = {}) {
  const q = toCleanQueryString(params)
  const url = `${base}/api/products${q ? `?${q}` : ''}`
  const { res, source } = await fetchWithHtmlFallback(url, 'Products API')
  if (!res.ok) {
    let detail = ''
    try {
      const data = await safeParseJsonResponse(res, 'Products API')
      detail = data?.message || data?.error || ''
    } catch {
      detail = ''
    }
    throw new Error(detail || `Failed to load products (HTTP ${res.status})`)
  }
  const data = await safeParseJsonResponse(res, 'Products API')
  if (Array.isArray(data)) {
    return {
      data,
      meta: { page: 1, limit: data.length || 1, total: data.length, last_page: 1 },
    }
  }
  console.info('[productsApi] loaded from', source)
  return {
    data: Array.isArray(data?.data) ? data.data : [],
    meta: data?.meta || { page: 1, limit: 12, total: 0, last_page: 1 },
  }
}

export async function fetchProductCategories() {
  const primaryUrl = `${base}/api/categories`
  const fallbackUrl = `${base}/api/products/categories`
  let primary = await fetchWithHtmlFallback(primaryUrl, 'Categories API')
  let res = primary.res
  if (!res.ok) {
    const secondary = await fetchWithHtmlFallback(fallbackUrl, 'Categories API')
    res = secondary.res
  }
  if (!res.ok) {
    throw new Error('Failed to load categories')
  }
  let data = []
  try {
    data = await safeParseJsonResponse(res, 'Categories API')
  } catch {
    data = []
  }
  return Array.isArray(data) ? data : []
}

export async function fetchProduct(id) {
  const { res } = await fetchWithHtmlFallback(`${base}/api/products/${encodeURIComponent(id)}`, 'Product details API')
  if (!res.ok) {
    throw new Error('Failed to load product')
  }
  return safeParseJsonResponse(res, 'Product details API')
}

export async function patchStock(id, stockQuantity) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' }
  const token = getAdminToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  const res = await fetch(`${base}/api/admin/products/${id}/stock`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ stock_quantity: stockQuantity }),
  })
  if (!res.ok) {
    const t = await res.text()
    throw new Error(t || 'Stock update failed')
  }
  return res.json()
}
