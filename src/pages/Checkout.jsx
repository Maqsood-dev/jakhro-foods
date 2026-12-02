import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { store } from '../data/menu'
import { useStore } from '../context/StoreContext'

const initial = {
  name: '',
  phone: '',
  address: '',
  mode: 'delivery',
  payment: 'cod',
  notes: '',
}

function validPhone(v) {
  const digits = v.replace(/\D/g, '')
  return digits.length >= 10 && digits.length <= 11
}

export default function Checkout() {
  const { cartDetails, subtotal, delivery, total, placeOrder, setFulfillment } =
    useStore()
  const navigate = useNavigate()
  const [form, setForm] = useState(initial)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    setFulfillment(form.mode)
  }, [form.mode, setFulfillment])

  if (cartDetails.length === 0) {
    return (
      <div className="empty-page">
        <h1>Nothing to checkout</h1>
        <Link className="btn btn-primary" to="/menu">
          Back to menu
        </Link>
      </div>
    )
  }

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
    setErrors((e) => ({ ...e, [field]: undefined }))
  }

  function validate() {
    const next = {}
    if (!form.name.trim()) next.name = 'Enter your name'
    if (!validPhone(form.phone)) next.phone = 'Use a valid mobile number'
    if (form.mode === 'delivery' && !form.address.trim()) {
      next.address = 'We need an address for delivery'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    const order = await placeOrder({
      ...form,
      name: form.name.trim(),
      address: form.mode === 'pickup' ? store.address : form.address.trim(),
    })
    if (order) {
      navigate(`/orders/${order.id}`)
    }
    setSubmitting(false)
  }

  return (
    <div className="checkout-page">
      <header className="page-title">
        <h1>Checkout</h1>
        <p>We only take cash on delivery and pay-at-counter for pickup.</p>
      </header>

      <form className="checkout-form" onSubmit={handleSubmit} noValidate>
        <fieldset className="field-group">
          <legend>Contact</legend>
          <label className="field">
            <span>Name</span>
            <input
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
              autoComplete="name"
            />
            {errors.name && <em className="err">{errors.name}</em>}
          </label>
          <label className="field">
            <span>Mobile</span>
            <input
              value={form.phone}
              onChange={(e) => update('phone', e.target.value)}
              inputMode="tel"
              autoComplete="tel"
            />
            {errors.phone && <em className="err">{errors.phone}</em>}
          </label>
        </fieldset>

        <fieldset className="field-group">
          <legend>How you get it</legend>
          <div className="chip-row">
            <label className="chip">
              <input
                type="radio"
                name="mode"
                checked={form.mode === 'delivery'}
                onChange={() => update('mode', 'delivery')}
              />
              Delivery
            </label>
            <label className="chip">
              <input
                type="radio"
                name="mode"
                checked={form.mode === 'pickup'}
                onChange={() => update('mode', 'pickup')}
              />
              Pickup at shop
            </label>
          </div>
          {form.mode === 'delivery' ? (
            <label className="field">
              <span>Delivery address</span>
              <textarea
                rows={3}
                value={form.address}
                onChange={(e) => update('address', e.target.value)}
                autoComplete="street-address"
              />
              {errors.address && <em className="err">{errors.address}</em>}
            </label>
          ) : (
            <p className="pickup-note">
              Collect from {store.address}. Order ready in about 25 minutes.
            </p>
          )}
        </fieldset>

        <label className="field">
          <span>Order note (optional)</span>
          <input
            value={form.notes}
            onChange={(e) => update('notes', e.target.value)}
            placeholder="Gate code, less oil, etc."
          />
        </label>

        <fieldset className="field-group">
          <legend>Payment</legend>
          <label className="check-row">
            <input type="radio" checked readOnly />
            <span>Cash {form.mode === 'pickup' ? 'at counter' : 'on delivery'}</span>
          </label>
        </fieldset>

        <aside className="checkout-summary">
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
          <button
            type="submit"
            className="btn btn-primary btn-wide"
            disabled={submitting}
          >
            Place order
          </button>
          <Link className="text-link" to="/cart">
            Edit bag
          </Link>
        </aside>
      </form>
    </div>
  )
}