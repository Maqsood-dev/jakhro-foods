import { Link } from 'react-router-dom'
import { freeDeliveryAbove } from '../data/menu'
import { useStore } from '../context/StoreContext'

export default function Cart() {
  const { cartDetails, subtotal, delivery, total, setQuantity, removeLine } = useStore()

  if (cartDetails.length === 0) {
    return (
      <div className="empty-page">
        <h1>Your bag is empty</h1>
        <p>Add something from the menu first.</p>
        <Link className="btn btn-primary" to="/menu">
          Browse menu
        </Link>
      </div>
    )
  }

  const away = Math.max(0, freeDeliveryAbove - subtotal)

  return (
    <div className="cart-page">
      <header className="page-title">
        <h1>Bag</h1>
        <p>{cartDetails.length} line{cartDetails.length !== 1 ? 's' : ''}</p>
      </header>

      <ul className="cart-lines">
        {cartDetails.map((line) => (
          <li key={line.key} className="cart-line">
            <img src={line.image} alt="" />
            <div className="cart-line-main">
              <h2>{line.name}</h2>
              {line.spice && <p>Spice: {line.spice}</p>}
              {line.extraLabels.length > 0 && (
                <p>Extras: {line.extraLabels.join(', ')}</p>
              )}
              <div className="qty-controls">
                <button
                  type="button"
                  onClick={() => setQuantity(line.key, line.quantity - 1)}
                  aria-label="Decrease"
                >
                  −
                </button>
                <span>{line.quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity(line.key, line.quantity + 1)}
                  aria-label="Increase"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                className="text-btn"
                onClick={() => removeLine(line.key)}
              >
                Remove
              </button>
            </div>
            <p className="line-total">Rs {line.lineTotal}</p>
          </li>
        ))}
      </ul>

      <aside className="cart-summary">
        {away > 0 && (
          <p className="hint">Rs {away} more for free delivery</p>
        )}
        <div className="sum-row">
          <span>Subtotal</span>
          <span>Rs {subtotal}</span>
        </div>
        <div className="sum-row">
          <span>Delivery</span>
          <span>{delivery === 0 ? 'Free' : `Rs ${delivery}`}</span>
        </div>
        <div className="sum-row total">
          <span>Total</span>
          <span>Rs {total}</span>
        </div>
        <Link className="btn btn-primary btn-wide" to="/checkout">
          Continue to checkout
        </Link>
      </aside>
    </div>
  )
}