import { useCallback, useEffect, useState } from 'react'

/** Last-resort HTTPS asset if remote image fails (real photo, not a data-URI placeholder). */
export const PRODUCT_IMAGE_FALLBACK =
  'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1600&q=85'

/**
 * Lazy-loaded product image with skeleton and broken-URL fallback.
 */
export default function ProductImage({
  src,
  alt = '',
  className = '',
  imgClassName = '',
  aspectClass = 'aspect-square',
}) {
  const [phase, setPhase] = useState('loading')
  const [activeSrc, setActiveSrc] = useState(src || PRODUCT_IMAGE_FALLBACK)

  useEffect(() => {
    setPhase('loading')
    setActiveSrc(src || PRODUCT_IMAGE_FALLBACK)
  }, [src])

  const onLoad = useCallback(() => {
    setPhase('loaded')
  }, [])

  const onError = useCallback(() => {
    setPhase('error')
    setActiveSrc((u) => (u === PRODUCT_IMAGE_FALLBACK ? u : PRODUCT_IMAGE_FALLBACK))
  }, [])

  const showSkeleton = phase === 'loading'

  return (
    <div className={`relative overflow-hidden bg-[#1a1a1a] ${aspectClass} ${className}`}>
      {showSkeleton ? (
        <div
          className="absolute inset-0 animate-pulse bg-gradient-to-r from-white/[0.04] via-white/[0.09] to-white/[0.04]"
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
        className={`h-full w-full object-cover transition duration-500 ease-out ${phase === 'loaded' ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.02]'} ${imgClassName}`}
      />
    </div>
  )
}
