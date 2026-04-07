const base = import.meta.env.VITE_API_URL || ''

export async function fetchCatalogProducts() {
  const res = await fetch(`${base}/api/catalog/products`)
  if (!res.ok) {
    throw new Error('Failed to load catalog')
  }
  return res.json()
}
