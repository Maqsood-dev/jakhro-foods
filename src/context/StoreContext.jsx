import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { deliveryFee, freeDeliveryAbove, menuItems as fallbackMenu } from '../data/menu'
import { loadCart, loadOrders, saveCart, saveOrders } from '../lib/storage'
import { cartApi, ordersApi, productsApi } from '../lib/api'
import { useAuth } from './AuthContext'

const StoreContext = createContext(null)

function lineKey(itemId, spice, extraIds) {
  const sorted = [...extraIds].sort().join(',')
  return `${itemId}|${spice || ''}|${sorted}`
}

function linePrice(base, extras, quantity, extrasCatalog) {
  const extraSum = extras.reduce((sum, id) => {
    const e = extrasCatalog.find((x) => x.id === id)
    return sum + (e ? e.price : 0)
  }, 0)
  return (base + extraSum) * quantity
}

export function StoreProvider({ children }) {
  const { user } = useAuth()
  const [products, setProducts] = useState(fallbackMenu)
  const [productsLoading, setProductsLoading] = useState(true)
  const [cart, setCart] = useState(loadCart)
  const [orders, setOrders] = useState(loadOrders)
  const [toast, setToast] = useState(null)
  const [fulfillment, setFulfillment] = useState('delivery')
  const syncCartRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    productsApi
      .list()
      .then((list) => {
        if (!cancelled && list?.length) setProducts(list)
      })
      .catch(() => {
        /* keep fallback menu when API is offline */
      })
      .finally(() => {
        if (!cancelled) setProductsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const showToast = useCallback((message) => {
    setToast(message)
    window.setTimeout(() => setToast(null), 2600)
  }, [])

  const persistCartLocal = useCallback((next) => {
    saveCart(next)
  }, [])

  const syncCartRemote = useCallback(
    async (lines) => {
      if (!user) return
      try {
        await cartApi.replace(lines)
      } catch {
        showToast('Could not sync bag to server')
      }
    },
    [user, showToast],
  )

  const afterCartChange = useCallback(
    (next) => {
      persistCartLocal(next)
      if (user) {
        clearTimeout(syncCartRef.current)
        syncCartRef.current = window.setTimeout(() => syncCartRemote(next), 400)
      }
    },
    [persistCartLocal, syncCartRemote, user],
  )

  const replaceCart = useCallback(
    (next) => {
      setCart(next)
      afterCartChange(next)
    },
    [afterCartChange],
  )

  useEffect(() => {
    if (!user) return
    let cancelled = false
    ;(async () => {
      try {
        const [remoteCart, remoteOrders] = await Promise.all([
          cartApi.get(),
          ordersApi.list(),
        ])
        if (cancelled) return
        if (remoteCart?.length) {
          setCart(remoteCart)
          persistCartLocal(remoteCart)
        } else if (cart.length) {
          await cartApi.replace(cart)
        }
        setOrders(remoteOrders || [])
        saveOrders(remoteOrders || [])
      } catch {
        if (!cancelled) showToast('Signed in, but could not load server data')
      }
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run when user signs in
  }, [user?.id])

  const addToCart = useCallback(
    (itemId, options = {}) => {
      const item = products.find((m) => m.id === itemId)
      if (!item) return
      const spice = options.spice ?? (item.spiceLevels?.[0] || item.spice_levels?.[0] || '')
      const extras = options.extras ?? []
      const qty = options.quantity ?? 1
      const key = lineKey(itemId, spice, extras)

      setCart((prev) => {
        const existing = prev.find((l) => l.key === key)
        let next
        if (existing) {
          next = prev.map((l) =>
            l.key === key ? { ...l, quantity: l.quantity + qty } : l,
          )
        } else {
          next = [
            ...prev,
            { key, itemId, spice, extras, quantity: qty },
          ]
        }
        afterCartChange(next)
        return next
      })
      showToast('Added to bag')
    },
    [afterCartChange, products, showToast],
  )

  const setQuantity = useCallback(
    (key, quantity) => {
      setCart((prev) => {
        let next
        if (quantity < 1) {
          next = prev.filter((l) => l.key !== key)
        } else {
          next = prev.map((l) => (l.key === key ? { ...l, quantity } : l))
        }
        afterCartChange(next)
        return next
      })
    },
    [afterCartChange],
  )

  const removeLine = useCallback(
    (key) => {
      setCart((prev) => {
        const next = prev.filter((l) => l.key !== key)
        afterCartChange(next)
        return next
      })
    },
    [afterCartChange],
  )

  const clearCart = useCallback(() => {
    replaceCart([])
    if (user) cartApi.clear().catch(() => {})
  }, [replaceCart, user])

  const cartDetails = useMemo(() => {
    return cart
      .map((line) => {
        const item = products.find((m) => m.id === line.itemId)
        if (!item) return null
        const extrasCatalog = item.extras || []
        const unitTotal = linePrice(item.price, line.extras, 1, extrasCatalog)
        return {
          ...line,
          name: item.name,
          image: item.image,
          unitPrice: unitTotal,
          lineTotal: unitTotal * line.quantity,
          extraLabels: line.extras
            .map((id) => extrasCatalog.find((e) => e.id === id)?.label)
            .filter(Boolean),
        }
      })
      .filter(Boolean)
  }, [cart, products])

  const subtotal = useMemo(
    () => cartDetails.reduce((s, l) => s + l.lineTotal, 0),
    [cartDetails],
  )

  const delivery = useMemo(() => {
    if (fulfillment === 'pickup') return 0
    if (subtotal === 0) return 0
    if (subtotal >= freeDeliveryAbove) return 0
    return deliveryFee
  }, [subtotal, fulfillment])

  const total = subtotal + delivery
  const cartCount = cart.reduce((s, l) => s + l.quantity, 0)

  const placeOrder = useCallback(
    async (checkout) => {
      if (cartDetails.length === 0) return null
      const payload = {
        items: cartDetails.map((l) => ({
          productId: l.itemId,
          name: l.name,
          quantity: l.quantity,
          spice: l.spice,
          extras: l.extraLabels,
          lineTotal: l.lineTotal,
        })),
        subtotal,
        deliveryFee: delivery,
        total,
        checkout,
        clearCart: true,
      }
      try {
        const order = await ordersApi.create(payload)
        setOrders((prev) => {
          const next = [order, ...prev]
          saveOrders(next)
          return next
        })
        replaceCart([])
        return order
      } catch (err) {
        showToast(err.message || 'Order failed')
        return null
      }
    },
    [cartDetails, delivery, replaceCart, showToast, subtotal, total],
  )

  const advanceOrderStatus = useCallback(async (orderId) => {
    try {
      const updated = await ordersApi.advanceStatus(orderId)
      setOrders((prev) => {
        const next = prev.map((o) =>
          o.id === orderId
            ? { ...o, status: updated.status, timeline: updated.timeline }
            : o,
        )
        saveOrders(next)
        return next
      })
    } catch {
      setOrders((prev) => {
        const flow = ['confirmed', 'preparing', 'out_for_delivery', 'delivered']
        const next = prev.map((o) => {
          if (o.id !== orderId) return o
          const idx = flow.indexOf(o.status)
          if (idx < 0 || idx >= flow.length - 1) return o
          const status = flow[idx + 1]
          return {
            ...o,
            status,
            timeline: [...o.timeline, { step: status, at: new Date().toISOString() }],
          }
        })
        saveOrders(next)
        return next
      })
    }
  }, [])

  const reorder = useCallback(
    (orderId) => {
      const order = orders.find((o) => o.id === orderId)
      if (!order) return
      order.items.forEach((row) => {
        const item = products.find((m) => m.name === row.name)
        if (item) {
          addToCart(item.id, {
            spice: row.spice,
            quantity: row.quantity,
            extras: (item.extras || [])
              .filter((e) => row.extras.includes(e.label))
              .map((e) => e.id),
          })
        }
      })
    },
    [orders, addToCart, products],
  )

  const value = {
    products,
    productsLoading,
    cart,
    cartDetails,
    cartCount,
    subtotal,
    delivery,
    total,
    orders,
    toast,
    addToCart,
    setQuantity,
    removeLine,
    clearCart,
    placeOrder,
    advanceOrderStatus,
    reorder,
    fulfillment,
    setFulfillment,
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore outside provider')
  return ctx
}