import { useCallback, useEffect, useState } from 'react'
import {
  PRODUCT_IMAGE_DEBUG,
  toSiteRelativeImageSrc,
  debugProductImagePipeline,
  isValidProductImagePath,
} from '../lib/productImagePath.js'

export { PRODUCT_IMAGE_FALLBACK } from '../lib/productImagePath.js'

export function normalizeProductImageSrc(rawSrc) {
  const value = typeof rawSrc === 'string' ? rawSrc.trim() : ''
  if (!value) return ''

  const siteRelative = toSiteRelativeImageSrc(value)
  const candidate = (siteRelative.trim() || value).replace(/\\/g, '/')
  const normalized = candidate.startsWith('/') ? candidate : `/${candidate}`

  if (isValidProductImagePath(normalized)) {
    return normalized.replace(/\/{2,}/g, '/')
  }

  return ''
}

export default function ProductImage({
  src,
  alt = '',
  className = '',
  imgClassName = '',
  aspectClass = 'aspect-[4/3]',
  debugRow = null,
  debugContext = 'ProductImage',
}) {
  const normalized = normalizeProductImageSrc(src)
  const [phase, setPhase] = useState(normalized ? 'loading' : 'invalid')
  const [activeSrc, setActiveSrc] = useState(normalized)

  useEffect(() => {
    const next = normalizeProductImageSrc(src)
    setActiveSrc(next)
    setPhase(next ? 'loading' : 'invalid')
    if (PRODUCT_IMAGE_DEBUG && debugRow) {
      debugProductImagePipeline(debugRow, `${debugContext}:mount`, next, null)
    }
  }, [src, debugRow, debugContext])

  const onLoad = useCallback(() => {
    setPhase('loaded')
    if (PRODUCT_IMAGE_DEBUG && debugRow) {
      debugProductImagePipeline(debugRow, `${debugContext}:load`, activeSrc, true)
    }
  }, [activeSrc, debugRow, debugContext])

  const onError = useCallback(() => {
    console.warn('[ProductImage] Broken image URL — hiding:', activeSrc)
    if (PRODUCT_IMAGE_DEBUG && debugRow) {
      debugProductImagePipeline(debugRow, `${debugContext}:error`, activeSrc, false)
    }
    setPhase('invalid')
    setActiveSrc('')
  }, [activeSrc, debugRow, debugContext])

  if (!activeSrc || phase === 'invalid') {
    return null
  }

  const showSkeleton = phase === 'loading'
  const imgVisible = phase === 'loaded'

  return (
    <div className={`relative overflow-hidden rounded-xl border border-neutral-200 bg-white ${aspectClass} ${className}`}>
      {showSkeleton ? (
        <div
          className="absolute inset-0 animate-pulse bg-gradient-to-r from-neutral-100 via-neutral-200 to-neutral-100"
          aria-hidden
        />
      ) : null}
      <img
        src={activeSrc}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={onLoad}
        onError={onError}
        className={`h-full w-full object-cover object-center transition duration-500 ease-out ${imgVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.02]'} ${imgClassName}`}
      />
    </div>
  )
}
