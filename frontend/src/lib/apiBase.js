/**
 * Laravel API base URL for axios clients.
 * In Vite dev, always prefer an explicit host so auth works even if the /api proxy is down.
 */
export function resolveLaravelApiBase() {
  const envBase = import.meta.env.VITE_API_URL
  if (envBase && String(envBase).trim() !== '') {
    return String(envBase).trim().replace(/\/$/, '')
  }
  const fb = import.meta.env.VITE_API_URL_FALLBACK || 'http://127.0.0.1:8000'
  return String(fb).trim().replace(/\/$/, '')
}
