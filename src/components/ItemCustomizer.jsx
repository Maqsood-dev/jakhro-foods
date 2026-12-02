import { useState } from 'react'
import { useStore } from '../context/StoreContext'

export default function ItemCustomizer({ item, onClose }) {
  const { addToCart } = useStore()
  const spiceLevels = item.spiceLevels || []
  const [spice, setSpice] = useState(spiceLevels[0] || '')
  const [extras, setExtras] = useState([])
  const [qty, setQty] = useState(1)

  const extraTotal = extras.reduce((sum, id) => {
    const e = item.extras.find((x) => x.id === id)
    return sum + (e ? e.price : 0)
  }, 0)
  const unit = item.price + extraTotal

  function toggleExtra(id) {
    setExtras((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  function handleAdd() {
    addToCart(item.id, { spice, extras, quantity: qty })
    onClose()
  }

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-title"
      >
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
          ×
        </button>
        <div className="modal-media">
          <img src={item.image} alt="" />
        </div>
        <div className="modal-body">
          <h2 id="item-title">{item.name}</h2>
          <p className="modal-blurb">{item.blurb}</p>
          <p className="modal-price">Rs {unit} each</p>

          {spiceLevels.length > 0 && (
            <fieldset className="field-group">
              <legend>Spice</legend>
              <div className="chip-row">
                {spiceLevels.map((level) => (
                  <label key={level} className="chip">
                    <input
                      type="radio"
                      name="spice"
                      checked={spice === level}
                      onChange={() => setSpice(level)}
                    />
                    {level}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {item.extras.length > 0 && (
            <fieldset className="field-group">
              <legend>Add-ons</legend>
              <div className="check-list">
                {item.extras.map((ex) => (
                  <label key={ex.id} className="check-row">
                    <input
                      type="checkbox"
                      checked={extras.includes(ex.id)}
                      onChange={() => toggleExtra(ex.id)}
                    />
                    <span>
                      {ex.label}
                      <em>+ Rs {ex.price}</em>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div className="qty-row">
            <span>Quantity</span>
            <div className="qty-controls">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className="qty-num">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          </div>

          <button type="button" className="btn btn-primary btn-wide" onClick={handleAdd}>
            Add to bag · Rs {unit * qty}
          </button>
        </div>
      </div>
    </div>
  )
}