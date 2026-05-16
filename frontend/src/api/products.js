import { getAdminToken } from '../lib/authTokens.js'
import {
  pickPrimaryImageFromRow,
  rowHasValidProductImage,
  toSiteRelativeImageSrc,
} from '../lib/productImagePath.js'

import { resolveLaravelApiBase } from '../lib/apiBase.js'

const base = resolveLaravelApiBase()
const directBackendBase = import.meta.env.VITE_API_URL_FALLBACK || 'http://127.0.0.1:8000'

/** Try Laravel absolute URL first; Vite `/api` proxy last (it often returns 502 if upstream is unreachable). */
function buildBackendCandidates() {
  const list = [base, directBackendBase, 'http://127.0.0.1:8000', 'http://localhost:8000']
  if (typeof window !== 'undefined') {
    list.push('')
  }
  return Array.from(new Set(list.filter((x) => typeof x === 'string')))
}

const backendCandidates = buildBackendCandidates()

async function safeParseJsonResponse(res, contextLabel) {
  const raw = await res.text()
  try {
    return JSON.parse(raw)
  } catch {
    const preview = String(raw || '').slice(0, 120).replace(/\s+/g, ' ')
    throw new Error(`${contextLabel} returned non-JSON response: ${preview || 'empty response'}`)
  }
}

function normalizeImagePath(value) {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim().replace(/\\/g, '/')
  if (!trimmed) return ''
  const rel = toSiteRelativeImageSrc(trimmed)
  if (rel.startsWith('/')) return rel.replace(/\/{2,}/g, '/')
  if (rel.startsWith('http://') || rel.startsWith('https://')) return rel
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed
  if (trimmed.startsWith('/')) return trimmed.replace(/\/{2,}/g, '/')
  return `/${trimmed}`.replace(/\/{2,}/g, '/')
}

function normalizeImagesArray(value) {
  let raw = value
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      raw = Array.isArray(parsed) ? parsed : raw
    } catch {
      raw = raw.trim() ? [raw] : []
    }
  }
  if (!Array.isArray(raw)) return []
  return raw.map((item) => normalizeImagePath(item)).filter(Boolean)
}

function normalizeProductRow(row) {
  const primary = (pickPrimaryImageFromRow(row) || '').trim()
  if (!primary || !rowHasValidProductImage(row)) {
    return null
  }
  const images = normalizeImagesArray(row?.images)
    .map((u) => toSiteRelativeImageSrc(u) || u)
    .filter((u) => typeof u === 'string' && u.startsWith('/images/products/'))
  const normalizedImages = images.length ? images : [primary]
  if (!normalizedImages.includes(primary)) normalizedImages.unshift(primary)
  return {
    ...row,
    image: primary,
    image_url: primary,
    images: normalizedImages,
  }
}

function filterValidProductRows(rows) {
  if (!Array.isArray(rows)) return []
  return rows.map((row) => normalizeProductRow(row)).filter(Boolean)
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
      const isHtml = contentType.includes('text/html')
      const gateway = [502, 503, 504].includes(res.status)
      const proxyPath = candidate === ''
      if (isHtml) {
        attempts.push(`${candidateUrl} -> html:${res.status}`)
        lastError = new Error(`${contextLabel} returned HTML from ${candidateUrl}`)
        continue
      }
      if (!res.ok && (gateway || (proxyPath && res.status >= 500))) {
        attempts.push(`${candidateUrl} -> ${res.status} (retry next base)`)
        lastError = new Error(`${contextLabel} HTTP ${res.status} from ${candidateUrl}`)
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

export async function fetchProductsByCategory(catalogCategory, params = {}) {
  const cat = encodeURIComponent(String(catalogCategory || '').trim())
  if (!cat) {
    throw new Error('fetchProductsByCategory: category is required')
  }
  const q = toCleanQueryString(params)
  const url = `${base}/api/products/category/${cat}${q ? `?${q}` : ''}`
  const { res, source } = await fetchWithHtmlFallback(url, 'Products by category API')
  if (!res.ok) {
    throw new Error(`Failed to load products for category (HTTP ${res.status})`)
  }
  const data = await safeParseJsonResponse(res, 'Products by category API')
  if (Array.isArray(data)) {
    const normalized = filterValidProductRows(data)
    return {
      data: normalized,
      meta: { catalog_category: cat, page: 1, limit: normalized.length || 1, total: normalized.length, last_page: 1 },
    }
  }
  console.info('[productsApi] category from', source)
  const normalizedRows = filterValidProductRows(data?.data)
  return {
    data: normalizedRows,
    meta: data?.meta || { page: 1, limit: 24, total: 0, last_page: 1 },
  }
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
    const normalized = filterValidProductRows(data)
    return {
      data: normalized,
      meta: { page: 1, limit: normalized.length || 1, total: normalized.length, last_page: 1 },
    }
  }
  console.info('[productsApi] loaded from', source)
  const normalizedRows = filterValidProductRows(data?.data)
  const meta = data?.meta || { page: 1, limit: 12, total: 0, last_page: 1 }
  return {
    data: normalizedRows,
    meta: { ...meta, total: normalizedRows.length, last_page: Math.max(1, Math.ceil(normalizedRows.length / (meta.limit || 12))) },
  }
}

export async function fetchProductCategories() {
  const primaryUrl = `${base}/api/products/categories`
  const fallbackUrl = `${base}/api/categories`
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
  const rows = Array.isArray(data) ? data : []
  return rows
    .map((row) => {
      const rawSlug = String(row?.filter_value || row?.slug || row?.id || '').trim()
      const value = rawSlug.toLowerCase()
      if (!value) return null
      return {
        ...row,
        id: value,
        slug: value,
        filter_value: value,
        label: row?.label || row?.name || value,
      }
    })
    .filter(Boolean)
}

export async function fetchProduct(id) {
  const { res } = await fetchWithHtmlFallback(`${base}/api/products/${encodeURIComponent(id)}`, 'Product details API')
  if (!res.ok) {
    throw new Error('Failed to load product')
  }
  const row = await safeParseJsonResponse(res, 'Product details API')
  const normalized = normalizeProductRow(row)
  if (!normalized) {
    throw new Error('Product has no valid image')
  }
  return normalized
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
