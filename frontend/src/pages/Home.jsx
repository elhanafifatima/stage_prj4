import { useEffect, useMemo, useState } from 'react'
import { fetchProducts } from '../api/products.js'
import Hero from '../components/Hero.jsx'
import BrandBar from '../components/BrandBar.jsx'
import TrendingSection from '../components/TrendingSection.jsx'
import PrecisionMonitoring from '../components/PrecisionMonitoring.jsx'
import EssentialTools from '../components/EssentialTools.jsx'
import NewsletterSection from '../components/NewsletterSection.jsx'
import Footer from '../components/Footer.jsx'

export default function Home() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const data = await fetchProducts()
        if (!cancelled) {
          setProducts(Array.isArray(data) ? data : [])
        }
      } catch (e) {
        if (!cancelled) {
          setErr(e.message)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const monitoring = useMemo(
    () => products.filter((p) => String(p.section).startsWith('monitoring')),
    [products],
  )
  const essential = useMemo(() => products.filter((p) => p.section === 'essential'), [products])

  return (
    <div className="min-h-screen bg-black text-white">
      <Hero />
      <BrandBar />
      {loading ? (
        <div className="flex justify-center border-b border-white/5 py-8" role="status" aria-live="polite">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-red-500" />
        </div>
      ) : null}
      {err ? (
        <div className="border-b border-red-600/30 bg-red-950/40 px-6 py-3 text-center text-sm text-red-200">
          API: {err} — start Laravel and MongoDB, then run{' '}
          <code className="rounded bg-black/40 px-1">php artisan db:seed</code>.
        </div>
      ) : null}
      <TrendingSection />
      <PrecisionMonitoring products={monitoring} />
      <EssentialTools products={essential} />
      <NewsletterSection />
      <Footer />
    </div>
  )
}
