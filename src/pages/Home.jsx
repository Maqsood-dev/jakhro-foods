import { Link } from 'react-router-dom'
import { menuItems, store } from '../data/menu'

const picks = menuItems.filter((m) => m.popular).slice(0, 3)

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Delivery & pickup</p>
          <h1>
            Lunch from the kitchen you already know at IBA Sukkur.
          </h1>
          <p className="lead">
            Rolls, biryani, chai and more.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary" to="/menu">
              Order now
            </Link>
            <Link className="btn btn-ghost" to="/orders">
              Track an order
            </Link>
          </div>
        </div>
        <div className="hero-visual">
          <img
            src="/menu/hero.jpg"
            alt=""
          />
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Regulars</h2>
          <Link to="/menu">Full menu</Link>
        </div>
        <ul className="pick-list">
          {picks.map((item) => (
            <li key={item.id}>
              <img src={item.image} alt="" />
              <div>
                <h3>{item.name}</h3>
                <p>{item.blurb}</p>
                <span>from Rs {item.price}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="section info-grid">
        <div>
          <h2>How it works</h2>
          <ol className="steps">
            <li>Pick items and spice level</li>
            <li>Pay cash on delivery or at counter</li>
            <li>Follow status on your orders page</li>
          </ol>
        </div>
        <div className="info-panel">
          <dl>
            <div>
              <dt>Free delivery</dt>
              <dd>On orders over Rs 800 within 4 km</dd>
            </div>
            <div>
              <dt>Pickup</dt>
              <dd>No delivery fee if you collect</dd>
            </div>
            <div>
              <dt>Kitchen hours</dt>
              <dd>{store.hours}</dd>
            </div>
          </dl>
        </div>
      </section>
    </>
  )
}