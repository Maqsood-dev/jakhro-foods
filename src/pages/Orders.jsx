import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext'

const statusCopy = {
  confirmed: 'Confirmed',
  preparing: 'In kitchen',
  out_for_delivery: 'On the way',
  delivered: 'Delivered',
}

function formatWhen(iso) {
  return new Date(iso).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function Orders() {
  const { orders, reorder } = useStore()

  if (orders.length === 0) {
    return (
      <div className="empty-page">
        <h1>No orders yet</h1>
        <p>When you place one, it shows up here with live status.</p>
        <Link className="btn btn-primary" to="/menu">
          Start an order
        </Link>
      </div>
    )
  }

  return (
    <div className="orders-page">
      <header className="page-title">
        <h1>Your orders</h1>
      </header>
      <ul className="order-list">
        {orders.map((order) => (
          <li key={order.id} className="order-card">
            <div className="order-card-top">
              <div>
                <strong>{order.id}</strong>
                <span>{formatWhen(order.createdAt)}</span>
              </div>
              <span className={`pill pill-${order.status}`}>
                {statusCopy[order.status] || order.status}
              </span>
            </div>
            <p className="order-items">
              {order.items.map((i) => `${i.quantity}× ${i.name}`).join(' · ')}
            </p>
            <div className="order-card-foot">
              <span>Rs {order.total}</span>
              <div className="order-actions">
                <Link to={`/orders/${order.id}`}>Details</Link>
                <button type="button" onClick={() => reorder(order.id)}>
                  Order again
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}