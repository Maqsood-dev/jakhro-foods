export default function MenuCard({ item, onSelect }) {
  return (
    <article className="menu-card">
      <button type="button" className="menu-card-hit" onClick={() => onSelect(item)}>
        <div className="menu-card-img">
          <img src={item.image} alt="" loading="lazy" />
          {item.popular && <span className="badge">Popular</span>}
        </div>
        <div className="menu-card-body">
          <h3>{item.name}</h3>
          <p>{item.blurb}</p>
          <div className="menu-card-foot">
            <span>Rs {item.price}</span>
            <span className="linkish">Customize</span>
          </div>
        </div>
      </button>
    </article>
  )
}