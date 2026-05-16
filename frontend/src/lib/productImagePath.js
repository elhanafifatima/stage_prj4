/**
 * Product images: only real files under /images/products/ (no placeholders or defaults).
 */

/** @deprecated Do not use for display — kept for imports that still reference the symbol. */
export const PRODUCT_IMAGE_FALLBACK = ''

/** Enable with VITE_DEBUG_PRODUCT_IMAGES=true in .env (dev only logs). */
export const PRODUCT_IMAGE_DEBUG =
  import.meta.env.DEV && String(import.meta.env.VITE_DEBUG_PRODUCT_IMAGES || '').toLowerCase() === 'true'

/** Must match backend `config/product_catalog.php` `catalog_to_folder` (disk folder names). */
const CATEGORY_FOLDER = {
  access_control: 'access_control',
  cine_lenses: 'cinema-lenses',
  cinema_lenses: 'cinema-lenses',
  dvr_nvr_systems: 'dvr_nvr_systems',
  networking_equipment: 'networking_equipment',
  sensor_modules: 'sensor-modules',
  storage_devices: 'storage_devices',
  surveillance_cameras: 'surveillance-cameras',
}

const PLACEHOLDER_FRAGMENTS = [
  'default-product',
  'default-camera',
  'placeholder',
  '/images/default/',
  '/images/placeholders/',
  '/images/generated/',
  '/images/categories/',
]

const VALID_PRODUCT_IMAGE_RE =
  /^\/images\/products\/[a-z0-9._/-]+\.(jpg|jpeg|png|webp|svg|avif)$/i

function collectKnownApiHosts() {
  const hosts = new Set(['127.0.0.1:8000', 'localhost:8000'])
  const candidates = [
    import.meta.env.VITE_API_URL,
    import.meta.env.VITE_API_URL_FALLBACK,
    'http://127.0.0.1:8000',
    'http://localhost:8000',
  ]
  for (const raw of candidates) {
    if (!raw || typeof raw !== 'string') continue
    const t = raw.trim()
    if (!t) continue
    try {
      const u = new URL(t.includes('://') ? t : `http://${t}`)
      hosts.add(u.host)
    } catch {
      /* ignore */
    }
  }
  return hosts
}

const KNOWN_API_HOSTS = collectKnownApiHosts()

export function isPlaceholderImagePath(path) {
  if (typeof path !== 'string' || !path.trim()) return true
  const lower = path.trim().replace(/\\/g, '/').toLowerCase()
  for (const frag of PLACEHOLDER_FRAGMENTS) {
    if (lower.includes(frag)) return true
  }
  return false
}

export function isValidProductImagePath(path) {
  if (typeof path !== 'string' || !path.trim()) return false
  const normalized = path.trim().replace(/\\/g, '/')
  if (isPlaceholderImagePath(normalized)) return false
  return VALID_PRODUCT_IMAGE_RE.test(normalized)
}

/**
 * Turn `http://127.0.0.1:8000/images/...` into `/images/...` for same-stack dev (Vite public/).
 */
export function toSiteRelativeImageSrc(raw) {
  if (typeof raw !== 'string') return ''
  const t = raw.trim().replace(/\\/g, '/')
  if (!t) return ''
  if (t.startsWith('/')) return t.replace(/\/{2,}/g, '/')
  try {
    const u = new URL(t)
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return t
    const path = `${u.pathname || ''}${u.search || ''}`.replace(/\\/g, '/')
    if (!path.startsWith('/images/')) return t
    if (KNOWN_API_HOSTS.has(u.host)) return path.replace(/\/{2,}/g, '/')
    if (u.hostname === '127.0.0.1' || u.hostname === 'localhost') return path.replace(/\/{2,}/g, '/')
  } catch {
    return t
  }
  return t
}

export function catalogKeyToProductImageFolder(row) {
  const raw = String(row?.catalog_category ?? row?.category_key ?? row?.category_id ?? '').trim()
  if (!raw) return ''
  if (/^[a-f0-9]{24}$/i.test(raw)) return ''
  const normalized = raw.toLowerCase().replace(/-/g, '_')
  if (CATEGORY_FOLDER[normalized]) return CATEGORY_FOLDER[normalized]
  return raw.toLowerCase().replace(/_/g, '-')
}

export function buildProductImagePathFromRow(row) {
  const imageName = typeof row?.image_name === 'string' ? row.image_name.trim().toLowerCase() : ''
  if (!imageName) return ''
  const folder = catalogKeyToProductImageFolder(row)
  if (!folder) return ''
  return `/images/products/${folder}/${imageName}`.replace(/\/{2,}/g, '/')
}

export function pickPrimaryImageFromRow(row) {
  const ordered = [row?.image_url, row?.image, Array.isArray(row?.images) ? row.images[0] : '']
  for (const u of ordered) {
    if (typeof u !== 'string') continue
    const t = u.trim().replace(/\\/g, '/')
    if (!t) continue
    const s = toSiteRelativeImageSrc(t)
    const candidate = s.startsWith('/') ? s.replace(/\/{2,}/g, '/') : s
    if (isValidProductImagePath(candidate)) return candidate
  }
  const fromName = buildProductImagePathFromRow(row)
  if (fromName && isValidProductImagePath(fromName)) return fromName.replace(/\/{2,}/g, '/')
  return ''
}

export function resolveProductImageSrcForRow(row) {
  return pickPrimaryImageFromRow(row)
}

export function rowHasValidProductImage(row) {
  return pickPrimaryImageFromRow(row) !== ''
}

export function debugProductImagePipeline(row, context, finalSrc, loadOk = null) {
  if (!PRODUCT_IMAGE_DEBUG) return
  const built = buildProductImagePathFromRow(row)
  const info = {
    context,
    name: row?.name,
    sku: row?.sku,
    image_name: row?.image_name,
    catalog_category: row?.catalog_category,
    category_key: row?.category_key,
    folder: catalogKeyToProductImageFolder(row),
    builtFromImageName: built || '(none)',
    rawImageUrl: row?.image_url,
    pickPrimary: pickPrimaryImageFromRow(row),
    finalSrc,
    loadOk,
  }
  console.info('[product-image]', info)
}
