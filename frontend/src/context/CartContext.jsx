import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { apiGetCart, apiPutCart } from '../api/clientApi.js'
import { useClientAccount } from './ClientAccountContext.jsx'

const CartContext = createContext(null)

const GUEST_KEY = 'optic_cart_guest_key'
const USER_CART_INIT_KEY = 'optic_cart_initialized_users'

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

function getInitializedUsers() {
  try {
    const raw = localStorage.getItem(USER_CART_INIT_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function markInitializedUser(userId) {
  if (!userId) return
  try {
    const prev = getInitializedUsers()
    if (!prev.includes(userId)) {
      localStorage.setItem(USER_CART_INIT_KEY, JSON.stringify([...prev, userId]))
    }
  } catch {
    /* ignore */
  }
}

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
          const initializedUsers = getInitializedUsers()
          const firstLogin = !initializedUsers.includes(clientId)
          if (firstLogin) {
            setLines([])
            await apiPutCart({
              client_id: clientId,
              lines: [],
            })
            markInitializedUser(clientId)
            return
          }

          await apiPutCart({
            client_id: clientId,
            guest_key: guestKey,
            lines: linesRef.current,
          })
        }
        const data = await apiGetCart({ clientId: clientId || undefined, guestKey })
        if (cancelled) {
          return
        }
        if (Array.isArray(data.lines)) {
          if (data.lines.length > 0 || linesRef.current.length === 0) {
            setLines(data.lines)
          }
        }
      } catch {
        /* offline or API down */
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
      apiPutCart({
        client_id: clientId || undefined,
        guest_key: guestKey,
        lines,
      }).catch(() => {})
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
