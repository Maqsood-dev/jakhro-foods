import { ShoppingBag, User } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { store } from '../data/menu'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'

export default function Layout() {
  const { user, logout } = useAuth()
  const { cartCount, toast } = useStore()
  const location = useLocation()

  const nav = [
    { to: '/menu', label: 'Menu' },
    { to: '/orders', label: 'Your orders' },
  ]

  return (
    <div className="site">
      <header className="header">
        <div className="header-inner">
          <Link to="/" className="logo">
            <span className="logo-mark">JF</span>
            <span className="logo-text">
              <strong>{store.name}</strong>
              <small>{store.tagline}</small>
            </span>
          </Link>
          <nav className="nav" aria-label="Primary">
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={location.pathname.startsWith(item.to) ? 'active' : ''}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="auth-pill">
            {user ? (
              <>
                <span className="auth-name">{user.displayName}</span>
                <button type="button" className="btn-text" onClick={logout}>
                  Sign out
                </button>
              </>
            ) : (
              <Link to="/login" className="auth-user-link" aria-label="Sign in">
                <User className="auth-user-icon" strokeWidth={1.75} aria-hidden />
              </Link>
            )}
          </div>
          <Link to="/cart" className="cart-pill">
            <ShoppingBag className="cart-icon" strokeWidth={1.75} aria-hidden />
            Bag
            {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
          </Link>
        </div>
      </header>
      <main className="main">
        <Outlet />
      </main>
      <footer className="footer">
        <p>
          {store.address} · {store.hours} · {store.phone}
        </p>
      </footer>
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}