const base = import.meta.env.VITE_API_URL || ''
import { getAdminToken } from '../lib/authTokens.js'

export async function fetchProducts(params = {}) {
  const q = new URLSearchParams(params).toString()
  const url = `${base}/api/products${q ? `?${q}` : ''}`
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error('Failed to load products')
  }
  return res.json()
}

export async function fetchProduct(id) {
  const res = await fetch(`${base}/api/products/${encodeURIComponent(id)}`)
  if (!res.ok) {
    throw new Error('Failed to load product')
  }
  return res.json()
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
