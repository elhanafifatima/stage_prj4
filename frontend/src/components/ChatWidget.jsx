import { useState } from 'react'
import { PL } from '../theme/precisionLens.js'

const CHAT_URL = import.meta.env.VITE_CHATBOT_URL || 'http://127.0.0.1:5000'

function fallbackReply(message) {
  const text = String(message || '').toLowerCase()
  if (text.includes('price') || text.includes('cost')) {
    return 'You can find current pricing on each product card in Catalog. I can also help you compare models by budget.'
  }
  if (text.includes('stock') || text.includes('available') || text.includes('availability')) {
    return 'Stock is shown per product and updates from our live inventory. Tell me the SKU or product name and I can guide you.'
  }
  if (text.includes('ship') || text.includes('delivery')) {
    return 'Standard shipping is free and express is available at checkout. Delivery timing is displayed before payment.'
  }
  if (text.includes('return') || text.includes('refund')) {
    return 'For returns and refunds, please open the Support page and include your order number so the team can assist quickly.'
  }
  if (text.includes('order') || text.includes('checkout') || text.includes('buy')) {
    return 'To place an order, sign in, add products to cart, then complete checkout. I can help with any checkout step.'
  }
  return 'I can help with products, pricing, stock availability, shipping, and orders. What would you like to do?'
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState([
    { role: 'bot', text: 'Need help choosing the right camera? Chat with our specialist.' },
  ])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const send = async () => {
    const text = input.trim()
    if (!text || loading) {
      return
    }
    setError(null)
    setMessages((m) => [...m, { role: 'user', text }])
    setInput('')
    setLoading(true)
    try {
      const res = await fetch(`${CHAT_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      })
      if (!res.ok) {
        throw new Error('Chat service unavailable')
      }
      const data = await res.json()
      setMessages((m) => [...m, { role: 'bot', text: data.reply?.trim() || fallbackReply(text) }])
    } catch (e) {
      setError(e.message)
      setMessages((m) => [
        ...m,
        {
          role: 'bot',
          text: 'I could not reach the specialist service. Start the Flask chatbot on port 5000.',
        },
      ])
    } finally {
      setLoading(false)
    }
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
        <div className="flex h-[420px] w-[min(100vw-2rem,360px)] flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0a0a0a] shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <span className="text-sm font-black uppercase tracking-wide text-white">VisionSecur Assistant</span>
            <button type="button" onClick={() => setOpen(false)} className="text-white/50 hover:text-white" aria-label="Close">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={
                  msg.role === 'user'
                    ? 'ml-8 rounded-lg px-3 py-2 text-white'
                    : 'mr-6 rounded-lg bg-[#121212] px-3 py-2 text-white/85'
                }
                style={msg.role === 'user' ? { backgroundColor: 'rgba(220,38,38,0.2)' } : undefined}
              >
                {msg.text}
              </div>
            ))}
            {loading ? <p className="text-xs text-white/40">Thinking…</p> : null}
            {error ? <p className="text-xs text-red-400">{error}</p> : null}
          </div>
          <div className="flex gap-2 border-t border-white/10 p-3">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              placeholder="Ask about optics, stock…"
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
