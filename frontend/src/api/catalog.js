function resolveApiBase() {
  const envBase = import.meta.env.VITE_API_URL
  if (envBase && String(envBase).trim() !== '') {
    return String(envBase).trim()
  }
  if (typeof window !== 'undefined' && window.location?.port === '5173') {
    return ''
  }
  return 'http://127.0.0.1:8000'
}

const base = resolveApiBase()

/** @deprecated Use fetchProducts from products.js (GET /api/products — full MongoDB catalog). */
export async function fetchCatalogProducts() {
  const res = await fetch(`${base}/api/products`)
  if (!res.ok) {
    throw new Error('Failed to load catalog')
  }
  const data = await res.json()
  return Array.isArray(data) ? data : []
}
