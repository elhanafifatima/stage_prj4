import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { apiGetCart, apiPutCart } from '../api/clientApi.js'
import { useClientAccount } from './ClientAccountContext.jsx'

const CartContext = createContext(null)

const GUEST_KEY = 'visionsecur_cart_guest_key'

function normalizeLines(rows) {
  if (!Array.isArray(rows)) return []
  return rows.map((line) => ({
    ...line,
    image_url: line?.image_url || line?.image || line?.imageUrl || '',
    image: line?.image || line?.image_url || line?.imageUrl || '',
  }))
}

function getGuestKey() {
  try {
    let k = localStorage.getItem(GUEST_KEY)
    if (!k) {
      k = crypto.randomUUID()
      localStorage.setItem(GUEST_KEY, k)
    }
    return k
  } catch {
    return `guest_${Math.random().toString(36).slice(2)}`
  }
}

/**
 * Guest and authenticated carts are isolated: logged-in users load/save by client_id only
 * so browsing as a guest never overwrites the account cart on first sign-in.
 */
export function CartProvider({ children }) {
  const { profile } = useClientAccount()
  const [lines, setLines] = useState([])
  const hydrated = useRef(false)
  const linesRef = useRef(lines)
  linesRef.current = lines

  useEffect(() => {
    hydrated.current = false
    let cancelled = false
    const guestKey = getGuestKey()
    const clientId = profile?.id

    ;(async () => {
      try {
        if (clientId) {
          const data = await apiGetCart({ clientId, guestKey: undefined })
          if (cancelled) {
            return
          }
          setLines(normalizeLines(data.lines))
        } else {
          const data = await apiGetCart({ clientId: undefined, guestKey })
          if (cancelled) {
            return
          }
          setLines(normalizeLines(data.lines))
        }
      } catch {
        if (!cancelled && !clientId) {
          setLines([])
        }
      } finally {
        if (!cancelled) {
          hydrated.current = true
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [profile?.id])

  useEffect(() => {
    if (!hydrated.current) {
      return
    }
    const guestKey = getGuestKey()
    const clientId = profile?.id
    const t = setTimeout(() => {
      if (clientId) {
        apiPutCart({
          client_id: clientId,
          lines,
        }).catch(() => {})
      } else {
        apiPutCart({
          guest_key: guestKey,
          lines,
        }).catch(() => {})
      }
    }, 450)
    return () => clearTimeout(t)
  }, [lines, profile?.id])

  const add = useCallback((product, qty = 1) => {
    setLines((prev) => {
      const i = prev.findIndex((l) => l.id === product.id)
      if (i >= 0) {
        return prev.map((l, j) => (j === i ? { ...l, quantity: l.quantity + qty } : l))
      }
      return [
        ...prev,
        {
          id: product.id,
          sku: product.sku ?? '',
          name: product.name ?? 'Product',
          image_url: product.image_url ?? product.image ?? '',
          unitPrice: Number(product.price) || 0,
          quantity: qty,
        },
      ]
    })
  }, [])

  const setQuantity = useCallback((id, quantity) => {
    const q = Math.max(0, Math.floor(Number(quantity) || 0))
    setLines((prev) => {
      if (q <= 0) {
        return prev.filter((l) => l.id !== id)
      }
      return prev.map((l) => (l.id === id ? { ...l, quantity: q } : l))
    })
  }, [])

  const removeLine = useCallback((id) => {
    setLines((prev) => prev.filter((l) => l.id !== id))
  }, [])

  const clearCart = useCallback(() => {
    setLines([])
  }, [])

  const count = useMemo(() => lines.reduce((a, l) => a + l.quantity, 0), [lines])

  const value = useMemo(
    () => ({ lines, add, setQuantity, removeLine, clearCart, count }),
    [lines, add, setQuantity, removeLine, clearCart, count],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider')
  }
  return ctx
}
