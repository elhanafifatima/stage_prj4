import { useCallback, useEffect, useState } from 'react'

/** Last-resort local asset if product/category image fails. */
export const PRODUCT_IMAGE_FALLBACK = '/images/default-product.jpg'

const LOCAL_PRODUCTS_IMAGE_RE = /^\/images\/products\/[a-z0-9-]+\/[a-z0-9._-]+\.jpg$/i

function isValidHttpUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return false
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function normalizeProductImageSrc(rawSrc) {
  const value = typeof rawSrc === 'string' ? rawSrc.trim() : ''
  if (!value) return PRODUCT_IMAGE_FALLBACK

  if (isValidHttpUrl(value)) {
    return value
  }

  const normalized = value.startsWith('/') ? value : `/${value}`
  if (normalized === PRODUCT_IMAGE_FALLBACK) {
    return PRODUCT_IMAGE_FALLBACK
  }

  if (LOCAL_PRODUCTS_IMAGE_RE.test(normalized)) {
    return normalized
  }

  return PRODUCT_IMAGE_FALLBACK
}

/**
 * Lazy-loaded product image with skeleton and broken-URL fallback.
 */
export default function ProductImage({
  src,
  alt = '',
  className = '',
  imgClassName = '',
  aspectClass = 'aspect-[4/3]',
}) {
  const [phase, setPhase] = useState('loading')
  const [activeSrc, setActiveSrc] = useState(normalizeProductImageSrc(src))

  useEffect(() => {
    setPhase('loading')
    setActiveSrc(normalizeProductImageSrc(src))
  }, [src])

  const onLoad = useCallback(() => {
    setPhase('loaded')
  }, [])

  const onError = useCallback(() => {
    // Keep noisy API/product issues visible while preserving UX.
    console.warn('[ProductImage] Broken image URL, falling back to default:', activeSrc)
    setPhase('error')
    setActiveSrc((u) => (u === PRODUCT_IMAGE_FALLBACK ? u : PRODUCT_IMAGE_FALLBACK))
  }, [activeSrc])

  const showSkeleton = phase === 'loading'

  return (
    <div className={`relative overflow-hidden rounded-xl border border-neutral-200 bg-white ${aspectClass} ${className}`}>
      {showSkeleton ? (
        <div
          className="absolute inset-0 animate-pulse bg-gradient-to-r from-neutral-100 via-neutral-200 to-neutral-100"
          aria-hidden
        />
      ) : null}
      <img
        src={activeSrc || PRODUCT_IMAGE_FALLBACK}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={onLoad}
        onError={onError}
        className={`h-full w-full object-cover object-center transition duration-500 ease-out ${phase === 'loaded' ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.02]'} ${imgClassName}`}
      />
    </div>
  )
}
