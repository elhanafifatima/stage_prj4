import { memo, useEffect, useRef, useState } from 'react'
import { postChatbotMessage } from '../api/chatbotApi.js'
import ProductImage from './ProductImage.jsx'
import { PL } from '../theme/precisionLens.js'

function looksLikeRandomConsonants(text) {
  if (text.length < 8) {
    return false
  }
  const words = text.toLowerCase().match(/[a-zA-Zà-ÿ]{3,}/g) || []
  if (!words.length) {
    return false
  }
  const vowels = /[aeiouyàáâãäåæéèêëìíîïòóôõöùúûü]/i
  return words.every((w) => !vowels.test(w))
}

function formatMad(n) {
  const v = Number(n)
  if (!Number.isFinite(v)) return '—'
  return `${v.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} MAD`
}

const ProductCard = memo(function ProductCard({ product }) {
  if (!product?.name) return null
  const img = product.image || product.image_url
  const category = (product.category || '').trim()
  const desc = (product.description || '').trim()
  const short = desc.length > 220 ? `${desc.slice(0, 220)}…` : desc
  const stock = product.stock_quantity ?? product.stock ?? 0

  return (
    <div className="mt-2 overflow-hidden rounded-lg border border-white/10 bg-[#141414]">
      <div className="relative aspect-[16/10] w-full border-b border-white/10 bg-neutral-200/10">
        <ProductImage
          src={img}
          alt={product.name}
          aspectClass="h-full w-full"
          className="rounded-none border-0"
          imgClassName="object-contain"
        />
      </div>
      <div className="space-y-1.5 p-3">
        <p className="text-xs font-black uppercase tracking-wide text-white">{product.name}</p>
        {category ? (
          <p className="text-[10px] font-bold uppercase tracking-wider text-white/45">{category}</p>
        ) : null}
        {product.sku ? (
          <p className="font-mono text-[10px] text-white/45">SKU {product.sku}</p>
        ) : null}
        <p className="text-sm font-bold tabular-nums" style={{ color: PL.red }}>
          {formatMad(product.price)}
        </p>
        <p className="text-[10px] font-bold uppercase tracking-wider text-white/50">
          Stock: {stock} {stock === 1 ? 'unit' : 'units'}
        </p>
        {short ? <p className="text-xs leading-relaxed text-white/65">{short}</p> : null}
      </div>
    </div>
  )
})

export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Ask for a product or price — answers use live catalog data. Try “show all products” to browse.',
      product: null,
      products: [],
      catalog_total: null,
    },
  ])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const sendTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (sendTimerRef.current) {
        clearTimeout(sendTimerRef.current)
      }
    }
  }, [])

  const dispatchMessage = async (rawText) => {
    const text = String(rawText || '').trim()
    if (!text) {
      return
    }
    const letters = text.replace(/[^a-zA-ZÀ-ÿ]/g, '').length
    if (letters < 2 && text.length < 8) {
      setError(null)
      setMessages((m) => [
        ...m,
        { role: 'user', text, product: null, products: [], catalog_total: null },
        {
          role: 'bot',
          text: 'Please write a few words with letters — not only numbers.',
          product: null,
          products: [],
          catalog_total: null,
        },
      ])
      setInput('')
      return
    }
    if (/^[\d\s.,:;+\-*/_=]+$/.test(text)) {
      setError(null)
      setMessages((m) => [
        ...m,
        { role: 'user', text, product: null, products: [], catalog_total: null },
        {
          role: 'bot',
          text: 'That looks like numbers only. Ask in plain language about a product or price.',
          product: null,
          products: [],
          catalog_total: null,
        },
      ])
      setInput('')
      return
    }
    if (looksLikeRandomConsonants(text)) {
      setError(null)
      setMessages((m) => [
        ...m,
        { role: 'user', text, product: null, products: [], catalog_total: null },
        {
          role: 'bot',
          text: 'Please use real words (for example “price of Sentinel” or “wide angle lens”).',
          product: null,
          products: [],
          catalog_total: null,
        },
      ])
      setInput('')
      return
    }
    setError(null)
    setMessages((m) => [...m, { role: 'user', text, product: null, products: [], catalog_total: null }])
    setLoading(true)
    try {
      const data = await postChatbotMessage(text)
      const reply = data.response || 'No response from assistant.'
      const showProducts = Array.isArray(data.products) && data.products.length > 0 ? data.products : []
      const primary = data.product && data.product.name ? data.product : showProducts[0] || null
      setMessages((m) => [
        ...m,
        {
          role: 'bot',
          text: reply,
          product: primary,
          products: showProducts,
          catalog_total: data.catalog_total ?? null,
        },
      ])
    } catch (e) {
      const msg = e.message || 'Request failed'
      setError(msg)
      setMessages((m) => [
        ...m,
        {
          role: 'bot',
          text: msg,
          product: null,
          products: [],
          catalog_total: null,
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  const send = (forcedText = null) => {
    if (loading) return
    const text = forcedText == null ? input.trim() : String(forcedText).trim()
    if (!text) return
    if (forcedText == null) {
      setInput('')
    }
    if (sendTimerRef.current) {
      clearTimeout(sendTimerRef.current)
    }
    sendTimerRef.current = setTimeout(() => {
      dispatchMessage(text)
      sendTimerRef.current = null
    }, 80)
  }

  return (
    <div className="fixed bottom-24 right-4 z-50 flex flex-col items-end gap-3 md:bottom-6 md:right-6">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 rounded-full border border-white/10 bg-[#121212] py-2.5 pl-4 pr-5 text-left shadow-xl"
        >
          <span
            className="flex h-9 w-9 items-center justify-center rounded-full text-white"
            style={{ backgroundColor: PL.red }}
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 0 1-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8Z"
              />
            </svg>
          </span>
          <span className="text-[10px] font-black uppercase tracking-wider text-white">Support online</span>
        </button>
      ) : null}

      {open ? (
        <div className="flex h-[min(85vh,520px)] w-[min(100vw-2rem,380px)] flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0a0a0a] shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <span className="text-sm font-black uppercase tracking-wide text-white">SecurLed Assistant</span>
            <button type="button" onClick={() => setOpen(false)} className="text-white/50 hover:text-white" aria-label="Close">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => send('show all products')}
                disabled={loading}
                className="rounded-full border border-white/20 px-3 py-1 text-[10px] font-black uppercase tracking-wide text-white/80 hover:bg-white/5 disabled:opacity-50"
              >
                Show All Products
              </button>
            </div>
            {messages.map((msg, i) => (
              <div key={i}>
                <div
                  className={
                    msg.role === 'user'
                      ? 'ml-6 rounded-lg px-3 py-2 text-white'
                      : 'mr-4 rounded-lg bg-[#121212] px-3 py-2 text-white/90'
                  }
                  style={msg.role === 'user' ? { backgroundColor: 'rgba(220,38,38,0.2)' } : undefined}
                >
                  <p className="whitespace-pre-wrap leading-snug">{msg.text}</p>
                </div>
                {msg.role === 'bot' &&
                (msg.catalog_total != null && msg.catalog_total > 0 ? (
                  <p className="mr-4 mt-1 text-[10px] font-bold uppercase tracking-wider text-white/40">
                    {msg.catalog_total} products in catalog
                    {msg.products?.length > 0 && msg.catalog_total > msg.products.length
                      ? ` · showing ${msg.products.length}`
                      : ''}
                  </p>
                ) : null)}
                {msg.role === 'bot' ? (
                  <div className="mr-4 mt-2 max-h-[min(52vh,400px)] space-y-2 overflow-y-auto overscroll-contain pr-1">
                    {(msg.products?.length ? msg.products : msg.product ? [msg.product] : []).map((p) => (
                      <ProductCard key={String(p.id || p.sku || p.name)} product={p} />
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
            {loading ? (
              <div className="mr-4 inline-flex items-center gap-2 rounded-lg bg-[#121212] px-3 py-2 text-xs text-white/70">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/70 [animation-delay:-0.2s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/70 [animation-delay:-0.1s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/70" />
                <span>Assistant is typing</span>
              </div>
            ) : null}
            {error ? <p className="text-xs text-red-400">{error}</p> : null}
          </div>
          <div className="flex gap-2 border-t border-white/10 p-3">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              placeholder="e.g. price of Sentinel camera…"
              className="flex-1 rounded-lg border border-white/15 bg-black px-3 py-2 text-sm text-white placeholder:text-white/35 focus:border-red-600/50 focus:outline-none"
            />
            <button
              type="button"
              onClick={send}
              disabled={loading}
              className="rounded-lg px-4 py-2 text-xs font-black uppercase text-white disabled:opacity-50"
              style={{ backgroundColor: PL.red }}
            >
              Send
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
