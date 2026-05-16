import { useEffect, useMemo, useState } from 'react'
import { fetchProducts } from '../api/products.js'
import Hero from '../components/Hero.jsx'
import BrandBar from '../components/BrandBar.jsx'
import TrendingSection from '../components/TrendingSection.jsx'
import PrecisionMonitoring from '../components/PrecisionMonitoring.jsx'
import EssentialTools from '../components/EssentialTools.jsx'
import NewsletterSection from '../components/NewsletterSection.jsx'
import Footer from '../components/Footer.jsx'
import { PL } from '../theme/precisionLens.js'

export default function Home() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const res = await fetchProducts({ paginate: false, limit: 120 })
        if (!cancelled) {
          setProducts(Array.isArray(res?.data) ? res.data : [])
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
    <div className="min-h-screen" style={{ backgroundColor: PL.cream, color: PL.navy }}>
      <Hero />
      <BrandBar />
      {loading ? (
        <div className="flex justify-center border-b py-8" style={{ borderColor: PL.border }} role="status" aria-live="polite">
          <div
            className="h-8 w-8 animate-spin rounded-full border-2 border-t-transparent"
            style={{ borderColor: `${PL.red}44`, borderTopColor: PL.red }}
          />
        </div>
      ) : null}
      {err ? (
        <div className="border-b px-6 py-3 text-center text-sm" style={{ backgroundColor: PL.redMuted, color: PL.navy, borderColor: PL.border }}>
          API: {err} — start Laravel and MongoDB, then run{' '}
          <code className="rounded px-1" style={{ backgroundColor: PL.peach }}>
            php artisan db:seed
          </code>
          .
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
