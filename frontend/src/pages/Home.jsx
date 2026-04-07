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
  const [err, setErr] = useState(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const data = await fetchProducts()
        if (!cancelled) {
          setProducts(data)
        }
      } catch (e) {
        if (!cancelled) {
          setErr(e.message)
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
