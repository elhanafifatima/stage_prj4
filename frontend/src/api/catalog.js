import { resolveLaravelApiBase } from '../lib/apiBase.js'

const base = resolveLaravelApiBase()

/** @deprecated Use fetchProducts from products.js (GET /api/products — full MongoDB catalog). */
export async function fetchCatalogProducts() {
  const res = await fetch(`${base}/api/products`)
  if (!res.ok) {
    throw new Error('Failed to load catalog')
  }
  const data = await res.json()
  return Array.isArray(data) ? data : []
}
