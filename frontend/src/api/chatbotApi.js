import axios from 'axios'

function resolveApiBase() {
  const envBase = import.meta.env.VITE_API_URL
  if (envBase && String(envBase).trim() !== '') {
    return String(envBase).trim()
  }
  if (typeof window !== 'undefined' && window.location?.port === '5173') {
    return ''
  }
  return 'http://127.0.0.1:8000'
}

const base = resolveApiBase()

const http = axios.create({
  baseURL: base,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
  timeout: 9000,
})

function parseError(error) {
  const status = error?.response?.status
  const data = error?.response?.data
  if (status === 504) return 'Could not reach chatbot service on port 5000. Start Flask service and retry.'
  if (status === 502) return 'Assistant service is temporarily unavailable. Please retry in a moment.'
  if (data?.response) return String(data.response)
  if (data?.message) return String(data.message)
  if (error?.code === 'ECONNABORTED') return 'Assistant timeout: request took too long. Please retry.'
  return error?.message || 'Chat request failed'
}

/**
 * Laravel POST /api/chatbot → Flask ML + Mongo-backed catalog.
 * @param {string} message
 * @returns {Promise<{ response: string, reply?: string, intent: string, confidence: number, extracted_query: string|null, product: object|null, products: object[], catalog_total: number|null }>}
 */
export async function postChatbotMessage(message) {
  try {
    const res = await http.post('/api/chatbot', { message })
    const d = res.data || {}
    const ct = d.catalog_total
    return {
      response: String(d.response ?? d.reply ?? '').trim(),
      reply: d.reply,
      intent: d.intent ?? 'unknown',
      confidence: typeof d.confidence === 'number' ? d.confidence : 0,
      extracted_query: d.extracted_query ?? null,
      product: d.product ?? null,
      products: Array.isArray(d.products) ? d.products : [],
      catalog_total: typeof ct === 'number' && Number.isFinite(ct) ? ct : null,
    }
  } catch (e) {
    throw new Error(parseError(e))
  }
}
