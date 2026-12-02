import { useMemo, useState } from 'react'
import { categories } from '../data/menu'
import { useStore } from '../context/StoreContext'
import ItemCustomizer from '../components/ItemCustomizer'
import MenuCard from '../components/MenuCard'

export default function Menu() {
  const { products: menuItems, productsLoading } = useStore()
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)

  const filtered = useMemo(() => {
    let list = menuItems
    if (category !== 'all') {
      list = list.filter((m) => m.category === category)
    }
    const q = query.trim().toLowerCase()
    if (q) {
      list = list.filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.blurb.toLowerCase().includes(q),
      )
    }
    return list
  }, [category, query])

  return (
    <div className="menu-page">
      <header className="page-title">
        <h1>Menu</h1>
        <p>Everything is made to order on the IBA Sukkur campus.</p>
      </header>

      <div className="menu-toolbar">
        <input
          type="search"
          placeholder="Search dishes"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="search-input"
        />
        <div className="cat-row">
          <button
            type="button"
            className={category === 'all' ? 'cat active' : 'cat'}
            onClick={() => setCategory('all')}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              className={category === c.id ? 'cat active' : 'cat'}
              onClick={() => setCategory(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {productsLoading && (
        <p className="empty-note">Loading menu from server…</p>
      )}

      {!productsLoading && filtered.length === 0 ? (
        <p className="empty-note">No matches. Try another word or category.</p>
      ) : (
        <div className="menu-grid">
          {filtered.map((item) => (
            <MenuCard key={item.id} item={item} onSelect={setSelected} />
          ))}
        </div>
      )}

      {selected && (
        <ItemCustomizer item={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  )
}