import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ordersApi } from '../lib/api'
import { useStore } from '../context/StoreContext'

const deliverySteps = [
  { id: 'confirmed', label: 'Order received' },
  { id: 'preparing', label: 'Preparing food' },
  { id: 'out_for_delivery', label: 'Out for delivery' },
  { id: 'delivered', label: 'Delivered' },
]

const pickupSteps = [
  { id: 'confirmed', label: 'Order received' },
  { id: 'preparing', label: 'Preparing food' },
  { id: 'out_for_delivery', label: 'Ready at counter' },
  { id: 'delivered', label: 'Picked up' },
]

const statusCopy = {
  confirmed: 'Confirmed',
  preparing: 'In kitchen',
  out_for_delivery: 'On the way',
  delivered: 'Delivered',
}

export default function OrderTrack() {
  const { orderId } = useParams()
  const { orders, advanceOrderStatus } = useStore()
  const local = orders.find((o) => o.id === orderId)
  const [remoteOrder, setRemoteOrder] = useState(null)
  const [loading, setLoading] = useState(!local)

  useEffect(() => {
    if (local) return
    let cancelled = false
    ordersApi
      .get(orderId)
      .then((data) => {
        if (!cancelled) setRemoteOrder(data)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [local, orderId])

  const order = local || remoteOrder

  if (loading && !order) {
    return (
      <div className="empty-page">
        <p>Loading order…</p>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="empty-page">
        <h1>Order not found</h1>
        <Link className="btn btn-primary" to="/orders">
          All orders
        </Link>
      </div>
    )
  }

  const steps = order.checkout.mode === 'pickup' ? pickupSteps : deliverySteps
  const currentIdx = steps.findIndex((s) => s.id === order.status)
  const canSimulate = order.status !== 'delivered'

  return (
    <div className="track-page">
      <header className="page-title">
        <p className="eyebrow">Order {order.id}</p>
        <h1>{statusCopy[order.status]}</h1>
        <p>
          {order.checkout.mode === 'pickup' ? 'Pickup' : 'Delivery'} for{' '}
          {order.checkout.name}
        </p>
      </header>

      <ol className="timeline">
        {steps.map((step, idx) => {
          const done = idx <= currentIdx
          return (
            <li key={step.id} className={done ? 'done' : ''}>
              <span className="dot" />
              <span>{step.label}</span>
            </li>
          )
        })}
      </ol>

      {canSimulate && (
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => advanceOrderStatus(order.id)}
        >
          Refresh status
        </button>
      )}

      <section className="receipt">
        <h2>Summary</h2>
        <ul>
          {order.items.map((item, i) => (
            <li key={i}>
              <span>
                {item.quantity}× {item.name}
                {item.spice ? ` (${item.spice})` : ''}
              </span>
              <span>Rs {item.lineTotal}</span>
            </li>
          ))}
        </ul>
        <div className="sum-row">
          <span>Total paid on delivery</span>
          <span>Rs {order.total}</span>
        </div>
        {order.checkout.notes && (
          <p className="note">Note: {order.checkout.notes}</p>
        )}
        <p className="addr">{order.checkout.address}</p>
      </section>

      <Link className="text-link" to="/orders">
        Back to orders
      </Link>
    </div>
  )
}